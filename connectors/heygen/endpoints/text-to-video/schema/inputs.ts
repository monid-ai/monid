import { z } from "zod";
import {
    CLIP_ASPECT_RATIOS,
    zClipDuration,
    zPrompt,
    zPromptEnhancement,
    zResolution,
    zSeed,
    zVideoModel,
} from "../../../schema/video.ts";

/**
 * `POST /v3/models/videos`, `mode: text_to_video` (TextToVideoRequest).
 */
export const zTextToVideoBody = z.strictObject({
    model: zVideoModel.optional(),
    mode: z.literal("text_to_video")
        .describe("The generation mode this endpoint serves.")
        .optional(),
    prompt: zPrompt.describe(
        "What to generate: subject, setting, camera, and the sound you " +
            "want (name the room tone and effects; put spoken lines in " +
            'double quotes; say "no music" to avoid a music bed). Up to ' +
            "16,000 characters.",
    ),
    resolution: zResolution.optional(),
    duration: zClipDuration(30)
        .describe(
            "Clip length in whole seconds, 5-30, or auto to fit the quoted " +
                "dialogue (8 seconds minimum, billed at the resolved " +
                "length). Clips over 15 seconds need prompt_enhancement " +
                "quality or turbo.",
        )
        .optional(),
    aspect_ratio: z.enum(CLIP_ASPECT_RATIOS)
        .describe(
            "21:9, 16:9 (the default), 4:3, 1:1, 3:4 or 9:16. At 1080p and " +
                "2k only 16:9 or 9:16.",
        )
        .optional(),
    prompt_enhancement: zPromptEnhancement.optional(),
    seed: zSeed.optional(),
});
