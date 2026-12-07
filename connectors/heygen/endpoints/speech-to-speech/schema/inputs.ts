import { z } from "zod";
import { zAssetUrl, zVoiceId } from "../../../schema/common.ts";

/** HeyGen's cap on the source recording, in seconds. */
export const MAX_SOURCE_SECONDS = 300;

/**
 * `POST /v3/models/audio/sts` (CreateSpeechConversionRequest).
 *
 * `model_id` is not mirrored: it has one value, which is its default.
 */
export const zSpeechToSpeechBody = z.strictObject({
    voice_id: zVoiceId.describe(
        "Voice to speak in: a public voice id from /voices, or a voice you " +
            "cloned via /voices/clone.",
    ),
    audio: zAssetUrl
        .describe(
            'The recording: { "type": "url", "url": "https://..." }, up to ' +
                "300 seconds and 32 MB; WAV, MP3, FLAC, OGG, M4A or AAC; " +
                "it must download within 60 seconds.",
        )
        .meta({ maxDurationSeconds: MAX_SOURCE_SECONDS }),
    remove_background_noise: z.boolean()
        .describe(
            "Clean the recording before converting. Default false; adds " +
                "latency.",
        )
        .optional(),
    seed: z.number().int().min(0).max(4294967295)
        .describe("Best-effort repeatable generation.")
        .optional(),
});
