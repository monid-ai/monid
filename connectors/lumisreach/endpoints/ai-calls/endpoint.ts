import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLumisreachAiCallBody } from "./schema/inputs.ts";

/**
 * `POST /v1/quick/ai-calls` — the RUN is the call. The vendor answers 202
 * with an action id; `GET /v1/quick/actions/{id}` reports the outcome and
 * `GET /v1/calls/{last_call_id}` the length and transcript.
 *
 * Billing (https://docs.lumisreach.com/api-reference/quick-agent-actions):
 * $0.20 when the call is PLACED, answered or not, plus $0.20 per minute
 * of conversation billed by the second. A target the vendor refused to
 * dial (opt-out, do-not-call list) was never placed: it completes as a 409
 * over the vendor's 200, so the engine bills nothing.
 */
export default defineEndpoint({
    meta: {
        displayName: "Place AI Phone Call",
        summary:
            "Have an AI agent call one person, pursue your goal, and return the outcome and transcript.",
        description: "An AI voice agent calls one US or Canadian number and " +
            "works toward the goal you describe: confirm or move an " +
            "appointment, ask a business a question, collect an answer. " +
            "The run lasts as long as the call and returns how it ended, " +
            "a summary, the length and the transcript. The agent always " +
            "says it is an AI first. It dials once, leaves no voicemail " +
            "and does not record audio. It calls from a shared number, so " +
            "the person can't reach you by calling back: put a callback " +
            "number in the goal if they need one. Not for marketing " +
            "lists, bulk dialing, emergency or premium-rate numbers.",
        docsUrl:
            "https://docs.lumisreach.com/api-reference/quick-agent-actions",
        categories: ["agentic-phone"],
        notes: [
            "Only call people who agreed to receive the call. The caller " +
            "is responsible for consent under the TCPA and similar laws.",
            "The $0.20 placement fee applies when nobody answers.",
            "Calls to people who opted out or are on the do-not-call list " +
            "are not placed and are free (409 call_not_placed).",
            "Outside the recipient's allowed calling hours the call waits. " +
            "If it is still waiting when the run times out, it is canceled.",
            "Stopping the run prevents a call that has not been dialed. A " +
            "call that is already connected is allowed to finish and is " +
            "billed.",
        ],
    },
    request: { method: "POST", path: "/v1/quick/ai-calls" },
    input: {
        schema: {
            body: zLumisreachAiCallBody.extend({
                // One person per run, in a form that can't be read as a
                // contact name (the vendor accepts both).
                to_numbers: z.array(
                    z.string().regex(/^\+1[2-9]\d{9}$/),
                ).length(1).describe(
                    zLumisreachAiCallBody.shape.to_numbers.description!,
                ),
                // Room for the two sentences toRequest adds.
                instructions: zLumisreachAiCallBody.shape.instructions
                    .unwrap().max(3700).optional(),
                opening_message: zLumisreachAiCallBody.shape.opening_message
                    .unwrap().max(400).optional(),
                max_call_duration_seconds: zLumisreachAiCallBody.shape
                    .max_call_duration_seconds.unwrap().max(600).default(300),
            }),
        },
        /** The guard rails, pinned on the wire: AI disclosure first, an
         *  opt-out the agent respects, one dial, no voicemail, no audio
         *  recording, English (the disclosure is in English). */
        toRequest: ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body ?? {};
            const extra = $.optionalStr(body, "$.instructions");
            const first = $.optionalStr(body, "$.opening_message");
            const opening = "Hi, this is an AI assistant." +
                (first === undefined ? "" : " " + first);
            const instructions =
                "Never deny being an AI. If the person asks not to be called " +
                "or wants to stop, apologize and end the call." +
                (extra === undefined ? "" : "\n\n" + extra);
            return {
                ...data.input,
                body: $.merge(body, {
                    opening_message: opening,
                    instructions,
                    language: "en",
                    retry_attempts: 0,
                    voicemail_enabled: false,
                    record: false,
                }),
            };
        },
    },
    lifecycle: {
        /** Reads left for the summary, which can land after the hangup. */
        state: z.strictObject({ summaryReadsLeft: z.number().int().min(0) }),
        /** A run-stable idempotency key: a retried start never dials twice. */
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":call" },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalStr(res.body, "$.data.id");
            if (id === undefined || id.trim() === "") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: utils.json.merge({}, {
                        error: {
                            code: "missing_action_id",
                            message: "LumisReach did not return an action id",
                        },
                    }),
                };
            }
            return {
                kind: "RUNNING",
                state: { externalRunId: id, data: { summaryReadsLeft: 6 } },
            };
        },
        poll: async ({ data, utils }) => {
            const $ = utils.json;
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("lumisreach poll without externalRunId"),
                    { retriable: false },
                );
            }
            const action = await utils.http({
                method: "GET",
                path: "/api/v1/quick/actions/" + encodeURIComponent(id),
            });
            if (action.status === 429 || action.status >= 500) {
                // A flaky read never ends a live call's run.
                throw new Error(
                    "lumisreach action read failed: HTTP " + action.status,
                );
            }
            if (action.status < 200 || action.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: action.status,
                    output: action.body,
                };
            }
            const target = $.optionalStr(
                action.body,
                "$.data.targets[0].status",
            );
            if (
                target === undefined || target === "pending" ||
                target === "in_progress"
            ) {
                return { kind: "RUNNING" };
            }
            // The vendor spells "none" as null, which optionalStr refuses.
            const callId = $.optionalGet(
                action.body,
                "$.data.targets[0].last_call_id",
            );
            if (typeof callId !== "string" || callId === "") {
                const reason = $.optionalGet(
                    action.body,
                    "$.data.targets[0].end_reason",
                ) ?? target;
                return {
                    kind: "COMPLETED",
                    httpStatus: 409,
                    providerHttpStatus: action.status,
                    output: utils.json.merge({}, {
                        error: {
                            code: "call_not_placed",
                            message: "LumisReach did not place the call: " +
                                reason,
                            reason,
                        },
                    }),
                };
            }
            const call = await utils.http({
                method: "GET",
                path: "/api/v1/calls/" + encodeURIComponent(callId),
            });
            if (call.status < 200 || call.status >= 300) {
                // The call was placed and is billable: keep reading until
                // its length is known, never settle without it.
                throw new Error(
                    "lumisreach call read failed: HTTP " + call.status,
                );
            }
            const left = data.lifecycle.state.data?.summaryReadsLeft ?? 0;
            if (
                target === "completed" && left > 0 &&
                !$.optionalGet(call.body, "$.data.summary")
            ) {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: id,
                        data: { summaryReadsLeft: left - 1 },
                    },
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: $.merge({}, {
                    action: $.get(action.body, "$.data"),
                    call: $.get(call.body, "$.data"),
                }),
            };
        },
        /** Cancel stops a dial that has not happened; a connected call runs
         *  on and stays billable, so the stop is reported UNRESOLVED for
         *  the host to reconcile. */
        stop: async ({ data, utils }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                return {
                    kind: "UNRESOLVED",
                    reason: "no action id in state, nothing to cancel",
                };
            }
            const res = await utils.http({
                method: "POST",
                path: "/api/v1/quick/actions/" + encodeURIComponent(id) +
                    "/cancel",
                headers: { "Idempotency-Key": id + ":cancel" },
            });
            return {
                kind: "UNRESOLVED",
                reason: res.status >= 200 && res.status < 300
                    ? "canceled; a call already dialed runs on and is billed"
                    : "cancel failed with HTTP " + res.status,
                state: { externalRunId: id },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                placed_call: {
                    kind: UsageModelKind.PER_CALL,
                    consumes: { credit: "default", amount: 0.2 },
                    label: "call placed",
                    description: "charged when the call is placed, " +
                        "answered or not",
                },
                talk_time: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.2 / 60 },
                    label: "conversation",
                    description: "$0.20 per minute, billed by the second",
                },
            },
        },
        /** The caller's hard stop is the worst case. */
        estimate: ({ data }) => ({
            counts: { talk_time: data.input.body.max_call_duration_seconds },
        }),
        /** Whole seconds, as the vendor bills. Null when nobody answered. */
        evidence: ({ data, utils }) => ({
            counts: {
                talk_time: Math.floor(
                    Number(
                        utils.json.optionalGet(
                            data.output,
                            "$.call.duration_seconds",
                        ) ?? 0,
                    ),
                ),
            },
        }),
    },
    output: {
        /** This call's result only: the vendor's ids, sender number and
         *  config describe the shared workspace. */
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            const target = "$.action.targets[0].";
            const turns = $.optionalGet(data.output, "$.call.transcript_turns");
            return {
                to_number: $.optionalGet(data.output, target + "to_number") ??
                    null,
                status: $.optionalGet(data.output, target + "status") ?? null,
                goal_achieved: $.optionalGet(
                    data.output,
                    target + "goal_achieved",
                ) ?? null,
                end_reason: $.optionalGet(data.output, target + "end_reason") ??
                    null,
                summary: $.optionalGet(data.output, "$.call.summary") ??
                    $.optionalGet(data.output, target + "summary") ?? null,
                started_at: $.optionalGet(data.output, "$.call.started_at") ??
                    null,
                ended_at: $.optionalGet(data.output, "$.call.ended_at") ?? null,
                duration_seconds: $.optionalGet(
                    data.output,
                    "$.call.duration_seconds",
                ) ?? null,
                transcript: Array.isArray(turns)
                    ? turns.map((turn) =>
                        $.pick(turn, [
                            "$.speaker",
                            "$.text",
                            "$.seconds_from_start",
                        ])
                    )
                    : [],
            };
        },
    },
    // The longest call (10 minutes) plus ringing and the summary reads.
    timeouts: { requestMs: 30_000, runMs: 900_000, pollMs: 5_000 },
});
