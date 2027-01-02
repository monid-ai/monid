import { z } from "zod";

/**
 * The JSON request body of `POST /api/v1/audio/transcriptions`, mirrored
 * from Function's published OpenAPI document
 * (https://functionvoice.ai/openapi.json, read 2026-11-30) — optionality
 * only, no defaults (design D25). `model` is left out: each endpoint pins
 * its own in `toRequest`, so a caller picks Dictate or Transcribe by
 * endpoint, never by field. The multipart form of the same route is not
 * mirrored; the engine sends JSON.
 *
 * Strict, like the API: an unknown key is refused before the wire.
 */
export const zFunctionAudioFormat = z.enum(["wav", "m4a", "pcm"]).describe(
    "`wav`, `m4a` (AAC) or `pcm` (raw 16-bit little-endian mono). The " +
        "bytes decide for WAV and M4A; `pcm` needs `sample_rate` unless it " +
        "is 16 kHz.",
);

export const zFunctionInputAudio = z.strictObject({
    data: z.string().min(1)
        // 24 MB of audio as base64: 24 × 1024 × 1024 × 4 / 3 characters.
        .max(33_554_432)
        .describe(
            "The recording as base64: the raw bytes, not a data URI. Up to " +
                "24 MB of audio and 10 minutes.",
        ),
    format: zFunctionAudioFormat,
});

export const zFunctionTranscriptionBody = z.strictObject({
    input_audio: zFunctionInputAudio,
    language: z.string().min(1).describe(
        "The language spoken, as an ISO-639-1 code such as `en` or `es`. " +
            "English if left out.",
    ).optional(),
    keyterms: z.array(z.string().min(1).max(100)).max(1000).describe(
        "Names and terms to spell exactly as given: people, products, " +
            "jargon. Up to 1,000, each up to 100 characters.",
    ).optional(),
    sample_rate: z.number().int().min(8000).max(48000).describe(
        "For `pcm` only: its sample rate in Hz (16000 if left out). Read " +
            "from the file for WAV and M4A.",
    ).optional(),
    response_format: z.enum(["json", "verbose_json"]).describe(
        "`verbose_json` adds `task`, `language` and `duration` (the " +
            "recording's length in seconds) to the answer.",
    ).optional(),
});
