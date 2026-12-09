import { z } from "zod";

/**
 * `POST /v2/text-to-speech/speech` request body: the `generateSpeech`
 * schema from the Telnyx OpenAPI spec (team-telnyx/openapi spec3.json,
 * commit 129679f8), optionality only (D25), narrowed where noted.
 *
 * VOICE IS THE PRICE: Telnyx bills each voice family at its own
 * per-character rate, so `voice` is the pricing selector and admits only
 * the families whose live pricing-API row is confirmed for this endpoint
 * (checked 2026-12-09): `Telnyx.Ultra.*`, `Inworld.Max.*`,
 * `Inworld.TTS2.*`, `Inworld.Mini.*` and the five `XAI.*` voices.
 * Other families (Minimax, Google Gemini, Resemble, AWS, Azure,
 * FishAudio, Bayan, Sukhan, KokoroTTS, Qwen3TTS, Soniox, Natural and
 * NaturalHD, LibriTTS, Humain, Rime, ElevenLabs) are left out until
 * their rates and output formats are confirmed for this endpoint.
 *
 * NOT MIRRORED: `provider` and the per-provider objects (`aws`, `azure`,
 * `elevenlabs`, `minimax`, `rime`, `resemble`, `xai`, `humain`) select
 * a voice outside the `voice` string, which would bypass the pricing
 * selector, and two of them carry a caller `api_key`; `voice_settings` is
 * an untyped bag; `text_type` (SSML) applies to AWS and Azure only;
 * `telnyx.temperature` applies to Natural/NaturalHD only;
 * `telnyx.response_format` is ignored by Ultra (always PCM, checked
 * live).
 */

/** Text ceiling. Output is inline base64 audio: 500 characters is about
 *  30 seconds of speech and about 2 MB of base64 for an Ultra voice at
 *  24 kHz PCM. The slowest family kept here (Inworld TTS2) took 14 s for
 *  1,000 characters against a gateway that gives up near 15 s. */
export const MAX_TTS_CHARS = 500;

/** Voice families with a confirmed rate (see the header). The voice part
 *  admits accented names (`Inworld.Max.Hélène`). */
export const TTS_VOICE_PATTERN =
    "^(Telnyx\\.Ultra\\.[^.\\s]+|Inworld\\.(Max|Mini|TTS2)\\.[^.\\s]+|" +
    "XAI\\.(eve|ara|rex|sal|leo))$";

export const zTelnyxTextToSpeechBody = z.strictObject({
    voice: z.string().regex(new RegExp(TTS_VOICE_PATTERN)).describe(
        "Voice id exactly as GET /v2/text-to-speech/voices lists it, and " +
            "the voice family sets the price per character: " +
            "`Telnyx.Ultra.<uuid>` ($0.000032), `Inworld.Max.<name>` and " +
            "`Inworld.TTS2.<name>` ($0.00001), `Inworld.Mini.<name>` " +
            "($0.0000055), or `XAI.eve` / `XAI.ara` / `XAI.rex` / " +
            "`XAI.sal` / `XAI.leo` ($0.000045).",
    ).optional(),
    text: z.string().min(1).max(MAX_TTS_CHARS).describe(
        `Text to speak, 1 to ${MAX_TTS_CHARS} characters. Every ` +
            "character is billed, spaces and punctuation included.",
    ),
    language: z.string().min(1).describe(
        "Language code such as `en-US`. How it is used varies by voice " +
            "family.",
    ).optional(),
    output_type: z.literal("base64_output").describe(
        "Always `base64_output`: the audio comes back as base64 in JSON. " +
            "Raw binary output is not offered.",
    ).optional(),
    disable_cache: z.boolean().describe(
        "Generate fresh audio instead of reusing a cached result for the " +
            "same voice and text. A cached result costs the same.",
    ).optional(),
    telnyx: z.strictObject({
        voice_speed: z.number().min(0.5).max(2).describe(
            "Speed multiplier, 0.5 to 2.0. Default 1.0.",
        ).optional(),
        volume: z.number().min(0).max(2).describe(
            "Volume, 0.0 to 2.0. Default 1.0.",
        ).optional(),
        emotion: z.enum([
            "neutral",
            "happy",
            "sad",
            "angry",
            "fearful",
            "disgusted",
            "surprised",
        ]).describe("Emotional tone.").optional(),
        sampling_rate: z.union([
            z.literal(8000),
            z.literal(16000),
            z.literal(24000),
        ]).describe(
            "Sample rate of the PCM audio in Hz. Default 24000.",
        ).optional(),
    }).describe(
        "Settings for `Telnyx.Ultra` voices; other voices ignore them.",
    ).optional(),
});
