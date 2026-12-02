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
            "Takes from a few seconds up to about 2.5 minutes.",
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
    // v1: requestTimeoutMs 180_000 / runTimeoutMs 240_000. One blocking
    // call of up to 150 seconds; HeyGen asks for a client timeout of 160.
    timeouts: { requestMs: 180_000, runMs: 240_000 },
    lifecycle: { start: startWithVoiceGate },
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
         *  source's. An unreadable one bills zero, never a guess. */
        evidence: ({ data, utils }) => {
            const duration = utils.json.optionalGet(
                data.output,
                "$.data.duration",
            );
            return {
                counts: {
                    "SECOND": typeof duration === "number" && duration > 0
                        ? Math.ceil(duration)
                        : 0,
                },
            };
        },
    },
});
