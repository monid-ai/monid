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
            "gives the best quality at $0.015 per 1,000 characters; " +
            "heygen-voice-1-turbo is several times faster at $0.004 per " +
            "1,000. Returns a 44.1 kHz WAV link, the audio duration and, " +
            "on request, per-character and per-word timings for captions.",
        docsUrl:
            "https://developers.heygen.com/docs/voices/heygen-voice-speech",
        categories: ["speech"],
        notes: [
            "Billed per character of text, spaces and punctuation " +
            "included (not per byte: Chinese and English cost the same " +
            "per character).",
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
        /** $15 and $4 per 1,000,000 characters (HeyGen's list rates, Linear
         *  MON-773; the $15 confirmed by a receipt on 2026-12-01), written
         *  per character so the fold is exact. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                "voice_1_character": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    consumes: { credit: "default", amount: 0.000015 },
                    label: "Voice 1 characters",
                    description:
                        "characters spoken on heygen-voice-1 ($0.015 / 1,000)",
                },
                "voice_1_turbo_character": {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    consumes: { credit: "default", amount: 0.000004 },
                    label: "Voice 1 Turbo characters",
                    description:
                        "characters spoken on heygen-voice-1-turbo ($0.004 / 1,000)",
                },
            },
        },
        /** A character is a Unicode code point, which is what the input
         *  schema's 5,000 limit counts: `text.length` would count a
         *  character outside the basic plane (an emoji, a rare CJK
         *  ideograph) twice, and bill 5,000 of them as 10,000. Which
         *  unit HeyGen's own bill uses is not documented (tasks 11.3). */
        estimate: ({ data }) => {
            const characters = [...data.input.body.text].length;
            return {
                counts: data.input.body.model === "heygen-voice-1-turbo"
                    ? { "voice_1_turbo_character": characters }
                    : { "voice_1_character": characters },
            };
        },
        /** HeyGen's response reports no character count, and it bills the
         *  characters submitted, so the settle counts what the estimate
         *  counted, in the same unit. It runs on a 2xx only. */
        evidence: ({ data }) => {
            const characters = [...data.input.body.text].length;
            return {
                counts: data.input.body.model === "heygen-voice-1-turbo"
                    ? { "voice_1_turbo_character": characters }
                    : { "voice_1_character": characters },
            };
        },
    },
});
