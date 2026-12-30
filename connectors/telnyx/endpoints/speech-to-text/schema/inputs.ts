import { z } from "zod";

/**
 * `POST /v2/ai/audio/transcriptions` request body: the
 * `audio_public_audio_transcriptions_post` schema from the Telnyx OpenAPI
 * spec (read 2026-12-30), optionality only (D25), narrowed where noted.
 * The spec lists multipart only; the service takes the same fields as
 * JSON with `file_url` (checked live 2026-12-30).
 *
 * `model` is narrowed to the two Whisper models. NOT MIRRORED: `file` (a
 * multipart upload); `model_config`, which Whisper models reject with a
 * 400; `timestamp_granularities[]`, whose one value, `segment`, is what
 * `verbose_json` returns anyway.
 */
export const zTelnyxSpeechToTextBody = z.strictObject({
    file_url: z.string().regex(/^https?:\/\/[^\s\/]+\S*$/).describe(
        "Public http(s) link to the audio file itself: flac, mp3, mp4, " +
            "mpeg, mpga, m4a, oga, ogg, wav or webm, up to 100 MB. A link " +
            "that redirects is not followed.",
    ),
    model: z.enum([
        "distil-whisper/distil-large-v2",
        "openai/whisper-large-v3-turbo",
    ]).describe(
        "`distil-whisper/distil-large-v2`: English only, the faster one, " +
            "with timestamped segments. `openai/whisper-large-v3-turbo`: " +
            "multilingual, one segment with no usable timestamps. Same " +
            "price.",
    ),
    language: z.string().regex(/^[a-z]{2}$/).describe(
        "Spoken language as a two-letter code, such as `en` or `es`. Only " +
            "`openai/whisper-large-v3-turbo` accepts it.",
    ).optional(),
    response_format: z.literal("verbose_json").describe(
        "Always `verbose_json`, the format that reports the audio length.",
    ).optional(),
});
