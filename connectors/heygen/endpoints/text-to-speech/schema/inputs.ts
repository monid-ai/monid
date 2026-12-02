import { z } from "zod";
import { zVoiceId } from "../../../schema/common.ts";

/** The models with a rate line. `heygen-voice-1-turbo-free` is HeyGen's
 *  third: a no-charge model under per-user limits and shared capacity,
 *  which one operator key would exhaust for every caller. */
export const TTS_MODELS = ["heygen-voice-1", "heygen-voice-1-turbo"] as const;

/** Billed characters per run. HeyGen takes 10,000; the 180-second request
 *  window is sized for 5,000, which took about a minute in v1's runs. */
export const MAX_TTS_CHARS = 5000;

/**
 * `POST /v3/models/audio/tts` (CreateSpeechRequest).
 *
 * NOT MIRRORED: `seed`, `speed`, `pitch_shift`, `pitch_variance`,
 * `apply_text_normalization`, `pronunciation_dictionary` and
 * `output_format` (not offered by v1; each is its own increment, and
 * `output_format` has no confirmed rate), `previous_request_ids` /
 * `next_request_ids` (they name earlier requests of the whole HeyGen
 * workspace, which callers share) and `end_user_id` (it attributes usage
 * inside the operator's HeyGen account).
 */
export const zTextToSpeechBody = z.strictObject({
    voice_id: zVoiceId.describe(
        "Voice to speak with: a public voice id from /voices, or a voice " +
            "you cloned via /voices/clone.",
    ),
    text: z.string().min(1).max(MAX_TTS_CHARS).describe(
        `Text to speak, 1-${MAX_TTS_CHARS} characters. Billed per character.`,
    ),
    model: z.enum(TTS_MODELS)
        .describe(
            "heygen-voice-1 (the default; best quality, $0.015 per 1,000 " +
                "characters) or heygen-voice-1-turbo (faster, $0.004 per " +
                "1,000 characters).",
        )
        .optional(),
    language: z.string().min(1)
        .describe(
            "Language of the text as a lowercase ISO 639-1 code, e.g. en, " +
                "es, ja; a regional tag such as en-US is refused. Omit to " +
                "detect it from the text.",
        )
        .optional(),
    expressiveness_boost: z.number().min(0).max(1)
        .describe(
            "0.0-1.0, default 1.0: how much emphasis, pitch movement and " +
                "rhythm the voice uses. Lower it for a plainer read that " +
                "stays closer to a cloned speaker.",
        )
        .optional(),
    with_timestamps: z.boolean()
        .describe(
            "true adds original_characters and original_words: the start " +
                "and end time of each character and word, for captions. " +
                "Free.",
        )
        .optional(),
});
