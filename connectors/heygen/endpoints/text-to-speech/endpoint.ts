import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { startWithVoiceGate } from "../../schema/voice-gate.ts";
import { zTextToSpeechBody } from "./schema/inputs.ts";

/** POST /v3/models/audio/tts — Text to Speech */
export default defineEndpoint({
    meta: {
        displayName: "Text to Speech",
        summary: "Convert text to lifelike speech (WAV) with a public or " +
            "cloned HeyGen voice.",
        description: "Generate speech from up to 5,000 characters of text " +
            "with HeyGen Voice 1. Speak with any public voice from /voices " +
            "or a voice you cloned with /voices/clone; the language is " +
            "detected from the text or set explicitly. heygen-voice-1 " +
            "gives the best quality at $0.015 per minute of speech; " +
            "heygen-voice-1-turbo is several times faster at $0.004 per " +
            "minute. Returns a 44.1 kHz WAV link, the audio duration and, " +
            "on request, per-character and per-word timings for captions.",
        docsUrl:
            "https://developers.heygen.com/docs/voices/heygen-voice-speech",
        categories: ["speech"],
        notes: [
            "Billed per second of generated speech, rounded up. The same " +
            "text costs more in a language that reads slower, such as " +
            "Chinese.",
            "Up to about a minute for 5,000 characters on heygen-voice-1; " +
            "heygen-voice-1-turbo takes about 20 seconds.",
            "The completed run returns `audio_url`, a WAV file. Download " +
            "it promptly.",
            "A voice_id that is neither public nor yours answers 404 " +
            "before any charge. Find public voices with /voices.",
            "A voice that is still being prepared answers 409 " +
            "voice_not_ready at no charge; check it with /voices/get.",
        ],
    },
    endpoint: "/text-to-speech",
    request: { method: "POST", path: "/v3/models/audio/tts" },
    input: {
        schema: {
            // `model` is the rate selector: HeyGen's own default is sent,
            // so the estimate, the request and the settle name one model.
            body: zTextToSpeechBody.extend({
                model: zTextToSpeechBody.shape.model.unwrap()
                    .default("heygen-voice-1"),
            }),
            queryParams: z.strictObject({}),
        },
    },
    /** Keyless: the binding only opens the ownership window the gate
     *  reads. A key would refuse every public voice (design D3). */
    resources: { uses: [{ id: "heygen/voice" }] },
    // v1: requestTimeoutMs 180_000 / runTimeoutMs 240_000. One blocking
    // call, and 5,000 characters on heygen-voice-1 took 63 seconds.
    timeouts: { requestMs: 180_000, runMs: 240_000 },
    lifecycle: { start: startWithVoiceGate },
    usage: {
        /** HeyGen bills the speech it generates by its length, each call
         *  rounded up to a whole second: its Billing page counts HeyGen
         *  Voice in minutes, and one test key's 3.95 minutes are exactly
         *  its two calls of 17.08 and 218.44 seconds, each rounded up
         *  (2026-12-03, design D10). $0.015 and $0.004 per minute (HeyGen's
         *  list rates, Linear MON-773), written per second so the fold is
         *  exact. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                "voice_1_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.00025 },
                    label: "Voice 1 seconds",
                    description:
                        "seconds of speech on heygen-voice-1 ($0.015 / minute)",
                },
                "voice_1_turbo_second": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.SECOND,
                    consumes: { credit: "default", amount: 0.004 / 60 },
                    label: "Voice 1 Turbo seconds",
                    description:
                        "seconds of speech on heygen-voice-1-turbo ($0.004 / minute)",
                },
            },
        },
        /** The speech's length is unknown before the run, so the promise
         *  reads the text at 3 characters a second, below spoken Chinese
         *  (one syllable a character, about 4 to 5 a second), so that the
         *  hold covers the slowest text (design D6). A character is a
         *  Unicode code point, which is what the input schema's 5,000
         *  limit counts: `text.length` would count a character outside
         *  the basic plane (an emoji, a rare CJK ideograph) twice. */
        estimate: ({ data }) => {
            const seconds = Math.ceil([...data.input.body.text].length / 3);
            return {
                counts: data.input.body.model === "heygen-voice-1-turbo"
                    ? { "voice_1_turbo_second": seconds }
                    : { "voice_1_second": seconds },
            };
        },
        /** `duration` is the generated speech's length in seconds. An
         *  unreadable one bills zero, never a guess, and says so: the
         *  response's shape has changed. It runs on a 2xx only. */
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
                    "heygen text-to-speech answered without a duration, " +
                        "billing zero",
                    {},
                );
            }
            return {
                counts: data.input.body.model === "heygen-voice-1-turbo"
                    ? { "voice_1_turbo_second": seconds }
                    : { "voice_1_second": seconds },
            };
        },
    },
});
