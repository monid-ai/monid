import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJoinMeetingBody } from "./schema/inputs.ts";

/**
 * /join-meeting - the RUN is the meeting (saperly#place-calls' shape):
 * `POST /calls` sends Smitline in, `GET /calls/{id}` watches it, and stopping
 * the run makes it leave (`POST /calls/{id}/end`), keeping what it heard.
 *
 * SETTLE RACE: Smitline charges a call moments after it ends, so a terminal
 * record may still say `charge.status: pending`. Poll parks it on a
 * deterministic `graceLeft` countdown (fns have no clock): 24 ticks at 5 s =
 * 2 min, then the record is taken as it is and the connected seconds bill.
 */
export default defineEndpoint({
    meta: {
        displayName: "Join Meeting",
        summary: "Send an AI assistant to a Zoom, Teams or Google Meet " +
            "meeting to listen, speak for someone, and report back.",
        description: "Send Smitline to a meeting for someone. It joins from " +
            "the invite link, says it is their AI assistant, listens, " +
            "answers from your context when it is spoken to, and asks your " +
            "questions. The RUN is the meeting: it stays RUNNING until the " +
            "meeting ends, `maxMinutes` is reached or you stop the run, " +
            "which makes Smitline leave. It returns whether the objective " +
            "was met, a summary, decisions, action items, open questions " +
            "and the full transcript. Costs $0.15 a minute while it is in " +
            "the meeting, charged by the second.",
        docsUrl: "https://smitline.com/docs/meetings",
        notes: [
            "Joining takes a minute or two. If the meeting has a lobby, " +
            "someone must let Smitline AI in. Waiting there is free, and it " +
            "gives up after a while if nobody does.",
            "A meeting Smitline could not get into completes with `status` " +
            "`failed` and the reason, and costs nothing.",
            "Google Meet often turns away guests who join by link. Zoom and " +
            "Teams links work best.",
            "Smitline can be in a meeting once: a second run for the same " +
            "link while the first is there answers 409 `call_in_progress`.",
            "Start the run when the meeting starts: it joins at once and " +
            "does not wait for a scheduled time.",
        ],
    },
    endpoint: "/join-meeting",
    request: { method: "POST", path: "/calls" },
    input: { schema: { body: zJoinMeetingBody } },
    timeouts: {
        requestMs: 60_000,
        pollMs: 10_000,
        // a safety net past the longest meeting (240 min), its lobby and its
        // summary: Smitline leaves at maxMinutes by itself
        runMs: 5 * 60 * 60 * 1000,
    },
    usage: {
        /** $0.15 a minute charged by the second is $0.0025 a second, exactly:
         *  the fold equals Smitline's own charge. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "seconds in the meeting",
            consumes: { credit: "default", amount: 0.0025 },
        },
        /** At admission a one-minute floor; then the elapsed time, never past
         *  the caller's own cap. */
        estimate: ({ data }) => ({
            counts: {
                SECOND: Math.min(
                    Math.max(Math.ceil((data.elapsedMs ?? 0) / 1000), 60),
                    data.input.body.maxMinutes * 60,
                ),
            },
        }),
        updateEstimateEveryMs: 30_000,
        /** The seconds Smitline charged; before a charge is known, the seconds
         *  it was in the meeting. Waiting outside is in neither. */
        evidence: ({ data, utils }) => {
            const $ = utils.json;
            const status = $.optionalStr(data.output, "$.charge.status");
            const seconds = status === "not_charged"
                ? 0
                : status === "charged"
                ? $.optionalNum(data.output, "$.charge.billedSeconds")
                : $.optionalNum(data.output, "$.usage.voiceSeconds");
            return {
                counts: { SECOND: Math.max(Math.floor(seconds ?? 0), 0) },
            };
        },
        /** Smitline's own charge, in millionths of a dollar. */
        consolidate: ({ data, utils }) => {
            const $ = utils.json;
            const micros = $.optionalNum(data.output, "$.charge.amountMicros");
            const charged =
                $.optionalStr(data.output, "$.charge.status") === "charged";
            return {
                credits: {
                    ...(charged && micros !== undefined && micros > 0
                        ? { default: micros / 1_000_000 }
                        : {}),
                },
            };
        },
    },
    lifecycle: {
        state: z.object({ graceLeft: z.number().int().optional() }),
        /**
         * Sends Smitline in. Refusals come back in three kinds: what the
         * caller can fix is relayed (422, and a platform Smitline does not
         * join); a meeting Smitline is already in is 409 without the other
         * run's call id; everything else is about the pooled account or its
         * seats and answers 503 `provider_unavailable`, the vendor status kept.
         */
        start: async ({ data, utils, logger }) => {
            const $ = utils.json;
            // The run's own mark. An id Smitline takes as it is (a UUID) is
            // kept; any other is hashed to 128 bits rather than lowercased or
            // cut short, which could give two runs the same mark.
            const runId = data.run.runId;
            let mark = "monid-" + runId;
            if (!/^[a-z0-9-]{1,58}$/.test(runId)) {
                mark = "monid-h-";
                for (const seed of [1, 2, 3, 4]) {
                    let hash = Math.imul(seed, 0x9e3779b1);
                    for (let i = 0; i < runId.length; i++) {
                        hash = Math.imul(
                            hash ^ runId.charCodeAt(i),
                            0x5bd1e995,
                        );
                        hash ^= hash >>> 13;
                    }
                    mark += (hash >>> 0).toString(16).padStart(8, "0");
                }
            }
            // A start that is retried finds the call its first try placed,
            // also when that meeting is already over.
            const placed = await utils.http({
                method: "GET",
                path: "/v1/calls",
                queryParams: { task: mark },
            });
            const calls = placed.status === 200
                ? $.optionalGet(placed.body, "$.calls")
                : undefined;
            const own = (Array.isArray(calls) ? calls : []).find((call) =>
                $.optionalStr(call, "$.brief.task.id") === mark
            );
            const ownId = own === undefined
                ? undefined
                : $.optionalStr(own, "$.id");
            if (ownId !== undefined) {
                return { kind: "RUNNING", state: { externalRunId: ownId } };
            }
            // Without that answer nothing is started: it could be a second
            // visit to the same meeting.
            const res = placed.status !== 200 ? placed : await utils.http({
                method: "POST",
                path: "/v1/calls",
                body: {
                    ...data.input.body,
                    channel: "meeting",
                    task: { id: mark },
                },
            });
            if (
                placed.status !== 200 || res.status < 200 || res.status >= 300
            ) {
                const code = $.optionalStr(res.body, "$.error.code") ?? "";
                if (
                    (placed.status === 200 && res.status === 422) ||
                    code === "meeting_platform_unavailable"
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: res.status,
                        output: res.body,
                    };
                }
                if (code === "call_in_progress") {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 409,
                        output: {
                            error: {
                                code,
                                message: "Smitline is already in this " +
                                    "meeting. Wait for it to leave, then " +
                                    "try again.",
                            },
                        },
                    };
                }
                logger.error(
                    "Smitline did not take the meeting: answered as " +
                        "provider_unavailable, zero usage",
                    { providerHttpStatus: res.status, code },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "provider_unavailable",
                            message: "Smitline cannot join a meeting right " +
                                "now. Please try again in a few minutes.",
                        },
                    },
                };
            }
            const callId = $.optionalStr(res.body, "$.id");
            if (callId === undefined) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "malformed_call",
                            message: "Smitline answered without a call id.",
                        },
                    },
                };
            }
            return { kind: "RUNNING", state: { externalRunId: callId } };
        },
        poll: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const callId = data.lifecycle.state.externalRunId;
            if (callId === undefined) {
                throw Object.assign(
                    new Error("smitline poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/calls/" + callId,
            });
            // a record that cannot be read right now is not a meeting that
            // ended: only a 404 says it is gone
            if (res.status === 404) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 404,
                    output: {
                        error: {
                            code: "not_found",
                            message: "Smitline no longer has this meeting.",
                        },
                    },
                };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "smitline poll failed with HTTP " + res.status,
                );
            }
            const status = $.optionalStr(res.body, "$.status") ?? "";
            if (!["completed", "failed", "canceled"].includes(status)) {
                return { kind: "RUNNING", state: { externalRunId: callId } };
            }
            const charge = $.optionalStr(res.body, "$.charge.status");
            if (charge !== "charged" && charge !== "not_charged") {
                const left = data.lifecycle.state.data?.graceLeft ?? 24;
                if (left > 0) {
                    return {
                        kind: "RUNNING",
                        state: {
                            externalRunId: callId,
                            data: { graceLeft: left - 1 },
                        },
                        pollAfterMs: 5_000,
                    };
                }
                logger.warn(
                    "smitline charge never settled: billing the seconds in " +
                        "the meeting",
                    { callId, callStatus: status },
                );
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: res.body,
                state: { externalRunId: callId },
            };
        },
        /** Stopping the run makes Smitline leave. It then writes its report
         *  and charges, usually within half a minute: up to 90 s of waiting
         *  for both, else the host reconciles. */
        stop: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const callId = data.lifecycle.state.externalRunId;
            if (callId === undefined) {
                return {
                    kind: "UNRESOLVED",
                    reason: "no call id in state: nothing to leave",
                };
            }
            const end = await utils.http({
                method: "POST",
                path: "/v1/calls/" + callId + "/end",
                body: {},
            });
            logger.info("smitline asked to leave the meeting", {
                callId,
                status: end.status,
            });
            if (end.status < 200 || end.status >= 300) {
                return {
                    kind: "UNRESOLVED",
                    reason: "leaving the meeting failed with HTTP " +
                        end.status,
                    state: { externalRunId: callId },
                };
            }
            for (let attempt = 0; attempt < 18; attempt++) {
                await utils.sleep(5_000);
                const res = await utils.http({
                    method: "GET",
                    path: "/v1/calls/" + callId,
                });
                const charge = $.optionalStr(res.body, "$.charge.status");
                const status = $.optionalStr(res.body, "$.status") ?? "";
                if (
                    res.status === 200 &&
                    ["completed", "failed", "canceled"].includes(status) &&
                    (charge === "charged" || charge === "not_charged")
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: res.body,
                        state: { externalRunId: callId },
                    };
                }
            }
            return {
                kind: "UNRESOLVED",
                reason: "left the meeting, but the charge did not settle in " +
                    "time",
                state: { externalRunId: callId },
            };
        },
    },
    output: {
        /** The caller's view, field by field: how it ended and the report.
         *  Everything else on the record belongs to the pooled account (its
         *  balance, charge, dashboard link, the call's id). */
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            const result = $.optionalGet(data.output, "$.result");
            return {
                ...$.pick(data.output, [
                    "$.status",
                    "$.endReason",
                    "$.error",
                    "$.createdAt",
                    "$.answeredAt",
                    "$.endedAt",
                ]),
                result: result === undefined || result === null
                    ? null
                    : $.pick(result, [
                        "$.outcome",
                        "$.summary",
                        "$.reason",
                        "$.details",
                        "$.decisions",
                        "$.actionItems",
                        "$.openQuestions",
                        "$.transcript",
                        "$.durationSeconds",
                    ]),
            };
        },
    },
});
