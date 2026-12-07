import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { startWithVoiceGate } from "../../schema/voice-gate.ts";
import { zSpeechToSpeechBody } from "./schema/inputs.ts";

/** POST /v3/models/audio/sts — Speech to Speech */
export default defineEndpoint({
    meta: {
        displayName: "Speech to Speech",
        summary: "Convert a speech recording into a public or cloned " +
            "HeyGen voice, keeping the words and timing.",
        description: "Re-voice a recording of up to 5 minutes: HeyGen " +
            "Voice keeps every word, pause and the pacing of the source " +
            "and replaces the speaker's voice with a public voice from " +
            "/voices or one you cloned with /voices/clone. Optionally " +
            "removes background noise first. Returns a WAV link and its " +
            "duration, which equals the source's. Billed $0.002 per " +
            "second of audio ($0.12 per minute). Suited for dubbing your " +
            "own takes into a brand voice and for voice consistency " +
            "across recordings.",
        docsUrl: "https://developers.heygen.com/docs/voices/speech-to-speech",
        categories: ["speech"],
        notes: [
            "Billed per second of audio, rounded up to a whole second. " +
            "The 300-second ceiling is reserved up front, since the " +
            "recording's length is not known before the run.",
            "Takes from a few seconds up to about 2.5 minutes. If HeyGen " +
            "has not answered by then, the run keeps asking for the same " +
            "conversion for up to 10 minutes; it is converted and " +
            "charged once.",
            "The completed run returns `audio_url`, a WAV file. Download " +
            "it promptly.",
            "A voice_id that is neither public nor yours answers 404 " +
            "before any charge. Find public voices with /voices.",
        ],
    },
    endpoint: "/speech-to-speech",
    request: { method: "POST", path: "/v3/models/audio/sts" },
    input: {
        schema: {
            body: zSpeechToSpeechBody,
            queryParams: z.strictObject({}),
        },
    },
    /** Keyless, as on text-to-speech (design D3). */
    resources: { uses: [{ id: "heygen/voice" }] },
    // One blocking call of up to 150 seconds; HeyGen asks for a client
    // timeout of 160, and v1 allowed 180. The run budget is 10 minutes
    // (v1: 240 seconds) so that a conversion left unanswered can be asked
    // for again: the first call, the waits, and one more full conversion.
    // The cadence only paces those repeats; nothing else is polled. The
    // start and the poll repeat `600_000` (a fn reads no doc field): change
    // all three together; the 20-request test fails on any mismatch.
    timeouts: { requestMs: 180_000, runMs: 600_000, pollMs: 30_000 },
    lifecycle: {
        start: startWithVoiceGate,
        /**
         * Reached only when the start left the conversion unanswered
         * (`stage: "submit"`, schema/voice-gate.ts): the same request
         * again, under the same `Idempotency-Key`. HeyGen answers a
         * conversion it finished with that result, at no second charge,
         * for 24 hours; one still converting answers
         * `409 request_in_progress`; one it never received starts now.
         * A repeat that is itself unanswered (lost in transit, 408, 429,
         * 5xx, or that 409) waits `Retry-After` (at least a second, no
         * longer than the budget), or 30 seconds. Any other answer is
         * HeyGen's to this conversion and settles the run, a 2xx on its
         * duration. The voice gate already passed in the start and is
         * not asked again.
         *
         * NEVER BEFORE THE WAIT ENDS. The engine cuts a wait to what the
         * run budget has left and polls anyway, and a fn has no clock.
         * So the time since the start is summed from what the engine
         * records (the start's duration, every poll's duration) and the
         * waits this run asked for (`state.data.waitedMs`). When that
         * comes within a second of the 600-second budget, the last wait
         * was cut: nothing is sent, and the run times out at its budget.
         * At most 19 repeats, 20 requests in all, whatever `Retry-After`
         * says: as many as the 30-second wait fits in the budget, so a
         * short `Retry-After` cannot spend more of the limit every caller
         * shares. `timing.attempts` counts them, since every poll before
         * this one sent one. Either way the run then waits out its budget
         * and times out like any conversion never answered.
         */
        poll: async ({ data, utils, logger }) => {
            const state = data.lifecycle.state;
            if (state.stage !== "submit") {
                throw Object.assign(
                    new Error(
                        "heygen speech-to-speech poll without an " +
                            "unanswered conversion",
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
            if (
                state.timing.attempts >= 19 || elapsedMs + 1_000 >= 600_000
            ) {
                logger.warn("heygen speech-to-speech not asked again", {
                    repeats: state.timing.attempts,
                    elapsedMs,
                });
                return {
                    kind: "RUNNING",
                    pollAfterMs: Math.max(600_000 - elapsedMs, 1_000),
                };
            }
            const sent = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":sts" },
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
                        600_000,
                    )
                    : 30_000;
                logger.warn("heygen speech-to-speech still unanswered", {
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
    usage: {
        /** $0.12 per minute, written per second: `every: 60` would bill a
         *  41-second conversion as a whole minute. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.SECOND,
            consumes: { credit: "default", amount: 0.002 },
            label: "seconds of audio",
            description: "seconds of converted audio ($0.12 / minute)",
        },
        /** The source's length is not readable before the run, so the
         *  promise is HeyGen's 300-second cap. */
        estimate: () => ({ counts: { "SECOND": 300 } }),
        /** `duration` is the converted audio's length, which equals the
         *  source's. An unreadable one bills zero, never a guess, and
         *  says so: the response's shape has changed. */
        evidence: ({ data, utils, logger }) => {
            const duration = utils.json.optionalGet(
                data.output,
                "$.data.duration",
            );
            const seconds = typeof duration === "number" && duration > 0
                ? Math.ceil(duration)
                : 0;
            if (seconds === 0) {
                logger.warn(
                    "heygen speech-to-speech answered without a duration, " +
                        "billing zero",
                    {},
                );
            }
            return { counts: { "SECOND": seconds } };
        },
    },
});
