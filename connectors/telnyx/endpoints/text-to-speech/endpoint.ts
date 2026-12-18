import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxTextToSpeechBody } from "./schema/inputs.ts";

/**
 * Telnyx text-to-speech, `POST /v2/text-to-speech/speech`, one blocking
 * call answering `{base64_audio}` (no `data` envelope, so the provider's
 * `fromResponse` passes it through untouched).
 *
 * VOICE-DEPENDENT RATE AS A COMPOSITE (design D5, D19): one PER_UNIT
 * line per Telnyx pricing row, and the fns route the character count to
 * the line the `voice` prefix names. The schema's voice pattern admits
 * only these families, so the last branch is Inworld Max or TTS2.
 *
 * Rates come from the live pricing API, `GET /v2/pricing/products/
 * voice-api` (read 2026-12-09); each line cites its row. The response
 * carries no meter, so there is no `usage.consolidate`: the count is the
 * submitted text.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Text to Speech",
        summary: "Turn up to 500 characters of text into speech with a " +
            "Telnyx Ultra, Inworld or xAI voice, returned as base64 audio.",
        description: "Synthesize speech from 1 to 500 characters of text " +
            "(about 30 seconds of audio) and get the audio back inline as " +
            "`base64_audio`. Pick a voice from GET " +
            "/v2/text-to-speech/voices by its full id; the voice family " +
            "sets the price per character: Telnyx Ultra $0.000032, Inworld " +
            "Max and TTS2 $0.00001, Inworld Mini $0.0000055, xAI " +
            "$0.000045. Ultra voices return raw 16-bit little-endian mono " +
            "PCM with no header, at `telnyx.sampling_rate` (24000 Hz by " +
            "default), and accept speed, volume and emotion settings. " +
            "Inworld and xAI voices return MP3. Returns no hosted URL and " +
            "no word timings. For longer text, split it into several " +
            "calls; for a downloadable file link, use a text-to-speech " +
            "endpoint that returns a URL.",
        docsUrl: "https://developers.telnyx.com/docs/voice/tts",
        categories: ["speech"],
        notes: [
            "Ultra audio is headerless PCM: wrap it in a WAV header (16-bit, " +
            "mono, the requested sample rate) before playing it as a file.",
            "Every character of `text` is billed, including spaces, and a " +
            "repeat of an earlier request costs the same even when Telnyx " +
            "serves it from cache.",
            "An unknown voice id answers 400 and bills nothing.",
        ],
    },
    request: { method: "POST", path: "/text-to-speech/speech" },
    input: {
        schema: {
            // `voice` is the pricing selector, so it is required here
            // (Telnyx also takes `provider` plus a provider object, which
            // the mirror leaves out). `output_type` is pinned to the one
            // value that returns JSON.
            body: zTelnyxTextToSpeechBody.required({ voice: true }).extend({
                output_type: zTelnyxTextToSpeechBody.shape.output_type
                    .unwrap().default("base64_output"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                ultra_character: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    // pricing row "Call Control Features Telnyx Ultra
                    // Text-To-Speech - per character": 3.2e-05
                    consumes: { credit: "default", amount: 0.000032 },
                    label: "Ultra characters",
                    description:
                        "characters spoken by a Telnyx.Ultra voice ($0.000032 each)",
                },
                inworld_max_character: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    // pricing row "Call Control Features Inworldmax
                    // Text-To-Speech - per character": 1e-05, which
                    // covers the Inworld.Max and Inworld.TTS2 voices
                    consumes: { credit: "default", amount: 0.00001 },
                    label: "Inworld Max characters",
                    description:
                        "characters spoken by an Inworld.Max or Inworld.TTS2 voice ($0.00001 each)",
                },
                inworld_mini_character: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    // pricing row "Call Control Features Inworldmini
                    // Text-To-Speech - per character": 5.5e-06
                    consumes: { credit: "default", amount: 0.0000055 },
                    label: "Inworld Mini characters",
                    description:
                        "characters spoken by an Inworld.Mini voice ($0.0000055 each)",
                },
                generative_character: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CHARACTER,
                    // pricing row "Call Control Features Generative
                    // Text-To-Speech - per character": 4.5e-05, which
                    // covers the XAI voices (no row names xAI)
                    consumes: { credit: "default", amount: 0.000045 },
                    label: "xAI characters",
                    description:
                        "characters spoken by an XAI voice ($0.000045 each)",
                },
            },
        },
        /** The text IS the quantity, known before the run. A character
         *  is a Unicode code point: `text.length` would count an emoji
         *  twice. */
        estimate: ({ data }) => {
            const voice = data.input.body.voice;
            const chars = [...data.input.body.text].length;
            return {
                counts: voice.startsWith("Telnyx.Ultra.")
                    ? { "ultra_character": chars }
                    : voice.startsWith("Inworld.Mini.")
                    ? { "inworld_mini_character": chars }
                    : voice.startsWith("XAI.")
                    ? { "generative_character": chars }
                    : { "inworld_max_character": chars },
            };
        },
        /** Same count on a 2xx: the response reports no character
         *  meter, so the count is the text that was sent. */
        evidence: ({ data }) => {
            const voice = data.input.body.voice;
            const chars = [...data.input.body.text].length;
            return {
                counts: voice.startsWith("Telnyx.Ultra.")
                    ? { "ultra_character": chars }
                    : voice.startsWith("Inworld.Mini.")
                    ? { "inworld_mini_character": chars }
                    : voice.startsWith("XAI.")
                    ? { "generative_character": chars }
                    : { "inworld_max_character": chars },
            };
        },
    },
});
