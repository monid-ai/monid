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
    // The cadence only paces those repeats; nothing else is polled.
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
         * 5xx, or that 409) waits `Retry-After`, or 30 seconds, and the
         * run budget bounds the repeats: 20 at most. Any other answer is
         * HeyGen's to this conversion and settles the run, a 2xx on its
         * duration. The voice gate already passed in the start and is
         * not asked again.
         */
        poll: async ({ data, utils, logger }) => {
            if (data.lifecycle.state.stage !== "submit") {
                throw Object.assign(
                    new Error(
                        "heygen speech-to-speech poll without an " +
                            "unanswered conversion",
                    ),
                    { retriable: false },
                );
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
                logger.warn("heygen speech-to-speech still unanswered", {
                    status: sent?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    pollAfterMs: Number.isFinite(after) && after > 0
                        ? Math.min(
                            Math.max(Math.ceil(after * 1000), 1_000),
                            120_000,
                        )
                        : 30_000,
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
