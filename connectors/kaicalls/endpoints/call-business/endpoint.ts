import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCallBusinessBody } from "./schema/inputs.ts";

const shape = zCallBusinessBody.shape;

/** The RUN is the call: it stays RUNNING until the call ends and Kai's
 *  written answer is ready. */
export default defineEndpoint({
    meta: {
        displayName: "Call a Business",
        summary:
            "Phone a US or Canadian business, ask a question, and get back what they said.",
        description: "Kai places a real phone call to a business, talks to " +
            "whoever picks up, and returns a written answer in `summary`. " +
            "Use it when the answer is only available by phone: stock, " +
            "prices, opening hours, availability, order status. You don't " +
            "need to own a phone number. It does not call personal cell " +
            "phones, and it is not for sales or marketing calls. To run your " +
            "own number that also answers calls, use a provider that rents " +
            "numbers instead.",
        docsUrl: "https://www.kaicalls.com/docs/api",
        categories: ["agentic-phone"],
        notes: [
            "A call usually takes one to five minutes, longer on hold. Call " +
            "each business once per question.",
            "Calls go out only while the business is open: its listed hours, " +
            "or weekdays 9 AM to 5:30 PM its time when none are listed. One " +
            "number takes at most two calls a day. Otherwise nothing is " +
            "dialed or charged, and the error carries `next_allowed_time`.",
            "`summary` is Kai's account of the call and can also describe a " +
            "voicemail or an unanswered call; it is null when there is " +
            "nothing to report. `ended_reason` says why the call ended.",
            "Unanswered and busy calls are free. A voicemail Kai speaks into " +
            "is charged.",
            "Stopping the run does not hang up a live call. Use " +
            "`max_duration` to limit its length and cost.",
        ],
    },
    endpoint: "/call-business",
    request: { method: "POST", path: "/api/v1/calls" },
    input: {
        schema: {
            body: zCallBusinessBody.extend({
                max_duration: shape.max_duration.unwrap().default(600),
            }),
        },
    },
    timeouts: {
        requestMs: 60_000,
        pollMs: 5_000,
        // the 30-minute call ceiling plus the wait for the written answer
        runMs: 35 * 60 * 1000,
    },
    usage: {
        /** $0.22 a minute, billed by the second. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            label: "call time",
            consumes: { credit: "default", amount: 0.22 / 60 },
        },
        /** One minute at admission, then the time elapsed so far, never
         *  more than the caller's own cap. */
        estimate: ({ data }) => ({
            counts: {
                SECOND: Math.min(
                    data.input.body.max_duration,
                    Math.max(60, Math.ceil((data.elapsedMs ?? 0) / 1000)),
                ),
            },
        }),
        updateEstimateEveryMs: 30_000,
        /** The vendor's own billing rule: nothing under five seconds, and
         *  nothing for a call that never connected. */
        evidence: ({ data, utils }) => {
            const $ = utils.json;
            const seconds = $.optionalNum(data.output, "$.duration") ?? 0;
            const reason = ($.optionalStr(data.output, "$.ended_reason") ?? "")
                .toLowerCase();
            const free = seconds < 5 ||
                reason === "customer-did-not-answer" ||
                reason === "customer-busy" ||
                reason.includes("failed-to-connect") ||
                reason.startsWith("call.start.error");
            return { counts: { SECOND: free ? 0 : Math.ceil(seconds) } };
        },
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = $.pick(data.input.body!, [
                "$.to",
                "$.context",
                "$.max_duration",
            ]);
            // Braces would read as template variables in the call's script.
            const context = data.input.body!.context.replace(/[{}]/g, "");
            // The key belongs to one workspace with one calling agent.
            const list = await utils.http({
                method: "GET",
                path: "/api/v1/agents",
            });
            if (list.status < 200 || list.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: list.status,
                    output: list.body,
                };
            }
            const agentId = $.optionalStr(list.body, "$.agents[0].id");
            if (
                agentId === undefined ||
                $.optionalLen(list.body, "$.agents") !== 1
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: list.status,
                    output: {
                        error: {
                            code: "agent_setup",
                            message:
                                "The KaiCalls key must have exactly one agent. No call was placed.",
                        },
                    },
                };
            }
            // One key per run: the same key never dials twice, so a request
            // whose answer was lost is safe to send again. When KaiCalls
            // cannot say whether a call went out, the run throws: settling it
            // as a free error would hide a call that may be live.
            let unsure = false;
            for (let attempt = 1;; attempt++) {
                let res;
                try {
                    res = await utils.http({
                        method: "POST",
                        path: "/api/v1/calls",
                        headers: {
                            "Idempotency-Key": "monid:" + data.run.runId,
                        },
                        body: {
                            ...body,
                            context,
                            agent_id: agentId,
                            business_line_only: true,
                            schedule_outside_hours: false,
                        },
                    });
                } catch (error) {
                    if (attempt >= 3) throw error;
                    unsure = true;
                    await utils.sleep(3_000);
                    continue;
                }
                const code = $.optionalGet(res.body, "$.error.code");
                // A 5xx without a code is a gateway's, not KaiCalls' answer.
                if (res.status >= 500 && typeof code !== "string") {
                    if (attempt >= 3) {
                        throw new Error(
                            "KaiCalls did not say whether the call was placed",
                        );
                    }
                    unsure = true;
                    await utils.sleep(3_000);
                    continue;
                }
                if (code === "in_progress" && attempt < 6) {
                    unsure = true;
                    await utils.sleep(5_000);
                    continue;
                }
                if (
                    code === "in_progress" || code === "intent_expired" ||
                    code === "outcome_unknown"
                ) {
                    throw new Error(
                        "KaiCalls could not confirm whether the call was placed",
                    );
                }
                if (res.status < 200 || res.status >= 300) {
                    // After an unanswered try, only an error about this very
                    // request (it names the intent) rules the call out.
                    if (
                        unsure &&
                        $.optionalGet(res.body, "$.intent_id") === undefined
                    ) {
                        throw new Error(
                            "KaiCalls could not confirm whether the call was placed",
                        );
                    }
                    return {
                        kind: "COMPLETED",
                        httpStatus: res.status,
                        output: res.body,
                    };
                }
                const callId = $.optionalGet(res.body, "$.id");
                if (typeof callId !== "string") {
                    throw new Error("KaiCalls did not return a call id");
                }
                return { kind: "RUNNING", state: { externalRunId: callId } };
            }
        },
        poll: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const callId = data.lifecycle.state.externalRunId!;
            const bag = data.lifecycle.state.data ?? {};
            const failures = $.optionalNum(bag, "$.failures") ?? 0;
            const graceLeft = $.optionalNum(bag, "$.graceLeft") ?? 12;
            let res;
            try {
                res = await utils.http({
                    method: "GET",
                    path: "/api/v1/calls",
                    queryParams: { id: callId },
                });
            } catch (error) {
                // A lost read says nothing about the live call.
                if (failures >= 11) throw error;
            }
            // So does any refused read, a 404 included: the call was placed, and
            // ending the run here would record it as free.
            if (res === undefined || res.status < 200 || res.status >= 300) {
                if (failures >= 11) {
                    throw new Error("KaiCalls call reads keep failing");
                }
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: callId,
                        data: { failures: failures + 1, graceLeft },
                    },
                };
            }
            // KaiCalls sends null for what it does not have yet; drop those so
            // an absent field reads as absent everywhere below.
            const call = Object.fromEntries(
                Object.entries(res.body ?? {}).filter((entry) =>
                    entry[1] !== null
                ),
            );
            // Every other status (ended, completed, failed, no-answer) is final.
            const live = [
                "queued",
                "ringing",
                "in-progress",
                "in_progress",
                "started",
                "forwarding",
            ];
            if (
                live.includes($.optionalStr(call, "$.status") ?? "")
            ) {
                return { kind: "RUNNING", state: { externalRunId: callId } };
            }
            // The duration and summary land a few seconds after the call ends.
            const seconds = $.optionalNum(call, "$.duration");
            const settled = seconds !== undefined &&
                (seconds < 5 ||
                    $.optionalStr(call, "$.summary") !== undefined);
            if (!settled && graceLeft > 0) {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: callId,
                        data: { failures: 0, graceLeft: graceLeft - 1 },
                    },
                };
            }
            if (seconds === undefined) {
                logger.warn("kaicalls call ended without a duration", {
                    callId,
                });
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: call,
            };
        },
        /** There is no hang-up route, so a stop watches briefly for the call
         *  to end by itself, then leaves the bill for the host to settle. */
        stop: async ({ data, utils }) => {
            const $ = utils.json;
            const callId = data.lifecycle.state.externalRunId;
            if (callId === undefined) return;
            // The same live statuses as in poll; any other one is final.
            const live = [
                "queued",
                "ringing",
                "in-progress",
                "in_progress",
                "started",
                "forwarding",
            ];
            for (let attempt = 0; attempt < 6; attempt++) {
                if (attempt > 0) await utils.sleep(15_000);
                const res = await utils.http({
                    method: "GET",
                    path: "/api/v1/calls",
                    queryParams: { id: callId },
                });
                const call = Object.fromEntries(
                    Object.entries(res.body ?? {}).filter((entry) =>
                        entry[1] !== null
                    ),
                );
                const status = $.optionalStr(call, "$.status");
                if (
                    res.status === 200 &&
                    status !== undefined && !live.includes(status) &&
                    $.optionalNum(call, "$.duration") !== undefined
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: call,
                    };
                }
            }
            return {
                kind: "UNRESOLVED",
                reason: "the call is still live and ends by its max_duration",
                state: { externalRunId: callId },
            };
        },
    },
    output: {
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            return {
                call_id: $.get(data.output, "$.id"),
                status: $.optionalStr(data.output, "$.status") ?? null,
                summary: $.optionalStr(data.output, "$.summary") ?? null,
                ended_reason: $.optionalStr(data.output, "$.ended_reason") ??
                    null,
                duration: $.optionalNum(data.output, "$.duration") ?? null,
            };
        },
        /** Vendor messages can carry the operator's billing links or hint at
         *  other callers' calls, so refusals are worded here. */
        fromError: ({ data, utils }) => {
            const $ = utils.json;
            const code = $.optionalStr(data.output, "$.error.code") ??
                "provider_error";
            const next = $.optionalStr(data.output, "$.next_allowed_time");
            const closed =
                "The business is closed or outside calling hours. No call was placed.";
            const declined =
                "KaiCalls does not call that number. No call was placed.";
            const refusals: Record<string, string> = {
                tcpa: closed,
                business_closed: closed,
                errand_daily_cap:
                    "That number cannot take another call yet. No call was placed.",
                line_type_mobile:
                    "That number is a cell phone, not a business line. No call was placed.",
                line_type_unverified:
                    "KaiCalls could not confirm that number is a business line. No call was placed.",
                invalid_number:
                    "That is not a working phone number. No call was placed.",
                dnc: declined,
                consent: declined,
            };
            const blockedBy = $.optionalStr(data.output, "$.blockedBy") ?? "";
            const refusal = refusals[blockedBy];
            if (refusal !== undefined) {
                return {
                    code: "blocked",
                    message: refusal,
                    blocked_by: blockedBy,
                    ...(next !== undefined ? { next_allowed_time: next } : {}),
                };
            }
            if (code === "blocked" || code === "payment_required") {
                return {
                    code: "provider_unavailable",
                    message:
                        "KaiCalls cannot place calls right now. No call was placed.",
                };
            }
            return {
                code,
                message: code === "invalid_request" || code === "agent_setup"
                    ? $.optionalStr(data.output, "$.error.message") ??
                        "Invalid request."
                    : "KaiCalls could not complete this request.",
            };
        },
    },
});
