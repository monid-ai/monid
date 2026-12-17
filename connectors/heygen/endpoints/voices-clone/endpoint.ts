import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVoiceCloneBody } from "./schema/inputs.ts";

/** POST /v3/models/audio/voices (instant) — Clone Voice */
export default defineEndpoint({
    meta: {
        displayName: "Clone Voice",
        summary: "Clone a voice from one recording into a reusable " +
            "voice_id. Free.",
        description: "Create a private instant voice from one recording of " +
            "one speaker, for /text-to-speech and /speech-to-speech. " +
            "Optionally steer how closely it follows the recording, or " +
            "give a photo of the speaker's setting to shape its ambience. " +
            "Returns voice_id and your name; the voice is usually ready " +
            "(ACTIVE) within about 10 seconds, which /voices/get shows. " +
            "Only your workspace can use it; free to create and to keep, " +
            "delete it with /voices/delete. Only clone voices you have " +
            "the right to use.",
        docsUrl:
            "https://developers.heygen.com/docs/voices/heygen-voice-instant-clone",
        categories: ["speech"],
        notes: [
            "Speaking with the voice before it is ACTIVE answers 409 " +
            "voice_not_ready at no charge; a recording HeyGen cannot fetch " +
            "or read ends the voice FAILED.",
            "image cannot be combined with gender or age.",
            "Cloned voices count toward a limit shared by every caller of " +
            "this endpoint; at the limit HeyGen answers " +
            "resource_limit_reached until a voice is deleted.",
            "If HeyGen's answer does not arrive, the run asks again for " +
            "up to 2 minutes; the voice is created, and yours, once.",
        ],
    },
    endpoint: "/voices/clone",
    request: { method: "POST", path: "/v3/models/audio/voices" },
    input: {
        schema: {
            // `name` is OURS, not HeyGen's: it labels the owned resource
            // and is removed before the wire (design D5).
            body: zVoiceCloneBody.extend({
                name: z.string().min(1).max(100).describe(
                    "Your label for this voice (1-100 characters), e.g. " +
                        "'Brand narrator (English)'. Kept with the voice " +
                        "you own; HeyGen never sees it.",
                ),
            }),
            queryParams: z.strictObject({}),
        },
    },
    resources: {
        provisions: [{
            id: "heygen/voice",
            /** On the RAW 2xx body. A 2xx with no readable id is never
             *  "nothing provisioned" for a create, so it throws. */
            seed: ({ data, utils }) => {
                const voiceId = utils.json.optionalGet(
                    data.output,
                    "$.data.voice_id",
                );
                if (typeof voiceId !== "string" || voiceId === "") {
                    throw new Error(
                        "HeyGen returned success but no voice id",
                    );
                }
                const name = utils.json.str(data.input.body ?? {}, "$.name");
                return {
                    resource: "heygen/voice",
                    externalId: voiceId,
                    identifier: name,
                    data: { name },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    // v1's endpoint-execution window, the provider's own. The cadence only
    // paces the repeats of a clone left unanswered; nothing else is
    // polled. The start and the poll repeat `120_000` (a fn reads no doc
    // field): change all three together.
    timeouts: { requestMs: 60_000, runMs: 120_000, pollMs: 10_000 },
    lifecycle: {
        /** HeyGen answers 202 with the id and prepares the voice in the
         *  background. `Idempotency-Key` is the run id, so a repeat returns
         *  the same voice instead of a second one. The upstream name
         *  `monid-<run id>` is how the voice gate tells a Monid clone from
         *  a public voice (schema/voice-gate.ts); it must keep that prefix.
         *
         *  A CLONE LEFT UNANSWERED KEEPS THE RUN OPEN. One lost in transit
         *  may have arrived, and one that meets this run's earlier attempt
         *  still being accepted answers `409 request_in_progress`: either
         *  way the voice may be created with no answer in hand. Relaying
         *  that, or failing the run, would leave a clone nobody owns, that
         *  counts against the limit every caller shares and that no caller
         *  can delete; and a new run would send a new key. So the run
         *  stays `RUNNING` (`stage: "submit"`) and the poll sends the same
         *  request again under the same key, after `Retry-After` (at least
         *  a second, no longer than the budget) or 10 seconds, HeyGen's
         *  "retry with backoff". Any other answer to the first request is
         *  HeyGen's and settles the run, a 2xx with the voice provisioned.
         */
        start: async ({ data, utils, logger }) => {
            const { name: _label, ...recording } = data.input.body;
            const res = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":clone" },
                body: {
                    ...recording,
                    mode: "instant",
                    name: "monid-" + data.run.runId,
                },
            }).catch((error) => {
                // Only a call that failed in transit: it may have arrived.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                res === undefined ||
                (res.status === 409 &&
                    utils.json.optionalGet(res.body, "$.error.code") ===
                        "request_in_progress")
            ) {
                const after = Number(res?.headers["retry-after"]);
                const waitMs = Number.isFinite(after) && after > 0
                    ? Math.min(
                        Math.max(Math.ceil(after * 1000), 1_000),
                        120_000,
                    )
                    : 10_000;
                logger.warn("heygen voice clone unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: { stage: "submit", data: { waitedMs: waitMs } },
                    pollAfterMs: waitMs,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
        /** Reached only when the start left the clone unanswered: the same
         *  request, body and key again. HeyGen answers a clone it accepted
         *  with that first 202 for 24 hours. A repeat that is itself
         *  unanswered (lost in transit, 408, 429, 5xx, or that 409) waits
         *  again; any other answer settles the run.
         *
         *  Never before the wait ends, and 11 repeats at most (as many as
         *  the 10-second wait fits in the 120-second budget), as on
         *  speech-to-speech: the time since the start is summed from the
         *  engine's timing and `state.data.waitedMs`, and within a second
         *  of the budget nothing is sent. Such a run times out with
         *  nothing provisioned, like any clone HeyGen never answered. */
        poll: async ({ data, utils, logger }) => {
            const state = data.lifecycle.state;
            if (state.stage !== "submit") {
                throw Object.assign(
                    new Error(
                        "heygen voice clone poll without an unanswered clone",
                    ),
                    { retriable: false },
                );
            }
            const waited = utils.json.optionalGet(
                state.data ?? {},
                "$.waitedMs",
            );
            const waitedMs = typeof waited === "number" ? waited : 0;
            const elapsedMs = state.timing.startRequestMs +
                state.timing.pollMsTotal + waitedMs;
            if (state.timing.attempts >= 11 || elapsedMs + 1_000 >= 120_000) {
                logger.warn("heygen voice clone not asked again", {
                    repeats: state.timing.attempts,
                    elapsedMs,
                });
                return {
                    kind: "RUNNING",
                    pollAfterMs: Math.max(120_000 - elapsedMs, 1_000),
                };
            }
            const { name: _label, ...recording } = data.input.body;
            const sent = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":clone" },
                body: {
                    ...recording,
                    mode: "instant",
                    name: "monid-" + data.run.runId,
                },
            }).catch((error) => {
                if (error?.retriable === true) return undefined;
                throw error;
            });
            if (
                sent === undefined || sent.status === 408 ||
                sent.status === 429 || sent.status >= 500 ||
                (sent.status === 409 &&
                    utils.json.optionalGet(sent.body, "$.error.code") ===
                        "request_in_progress")
            ) {
                const after = Number(sent?.headers["retry-after"]);
                const waitMs = Number.isFinite(after) && after > 0
                    ? Math.min(
                        Math.max(Math.ceil(after * 1000), 1_000),
                        120_000,
                    )
                    : 10_000;
                logger.warn("heygen voice clone still unanswered", {
                    status: sent?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: {
                        stage: "submit",
                        data: { waitedMs: waitedMs + waitMs },
                    },
                    pollAfterMs: waitMs,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: sent.status,
                output: sent.body,
            };
        },
    },
    output: {
        /** The id, and the caller's own label in place of the
         *  `monid-<run id>` the upstream voice is named. */
        fromResponse: ({ data, utils }) => ({
            voice_id: utils.json.str(data.output, "$.data.voice_id"),
            name: data.input.body.name,
        }),
    },
});
