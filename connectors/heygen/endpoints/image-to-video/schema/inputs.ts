import { z } from "zod";
import { zAssetUrl } from "../../../schema/common.ts";
import {
    zClipDuration,
    zPrompt,
    zPromptEnhancement,
    zResolution,
    zSeed,
    zVideoModel,
} from "../../../schema/video.ts";

/**
 * `POST /v3/models/videos`, `mode: image_to_video` (ImageToVideoRequest).
 *
 * `aspect_ratio` is not mirrored: HeyGen ignores it in this mode and the
 * output follows the image.
 */
export const zImageToVideoBody = z.strictObject({
    model: zVideoModel.optional(),
    mode: z.literal("image_to_video")
        .describe("The generation mode this endpoint serves.")
        .optional(),
    prompt: zPrompt.describe(
        "What happens from the image on: motion, camera, and the sound you " +
            "want (put spoken lines in double quotes). Up to 16,000 " +
            "characters.",
    ),
    image: zAssetUrl.describe(
        'First frame: { "type": "url", "url": "https://..." }, a public ' +
            "PNG or JPEG.",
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
    prompt_enhancement: zPromptEnhancement.optional(),
    seed: zSeed.optional(),
});
