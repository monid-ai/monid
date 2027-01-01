import { z } from "zod";
import { zAssetUrl } from "../../../schema/common.ts";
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
 * `POST /v3/models/videos`, `mode: reference_to_video`
 * (ReferenceToVideoRequest).
 *
 * `duration` stops at 15 here although HeyGen takes 30 in this mode:
 * v1's surface (tasks 1.3). Until 2026-12-02 a longer clip also billed
 * at a long-clip rate this connector carries no line for; HeyGen dropped
 * that rate, so 16-30 seconds is now a plain addition (tasks 11.4).
 */
export const zReferenceToVideoBody = z.strictObject({
    model: zVideoModel.optional(),
    mode: z.literal("reference_to_video")
        .describe("The generation mode this endpoint serves.")
        .optional(),
    prompt: zPrompt.describe(
        "What to generate. Name references by position: <Picture 1>, " +
            "<Picture 2> for images, <Video 1> for videos, <Audio 1> for " +
            "audio, e.g. '<Picture 1> walks through the street in " +
            "<Video 1>'. Up to 16,000 characters.",
    ),
    resolution: zResolution.optional(),
    duration: zClipDuration(15)
        .describe(
            "Clip length in whole seconds, 5-15, or auto to fit the quoted " +
                "dialogue (8 seconds minimum, billed at the resolved length).",
        )
        .optional(),
    aspect_ratio: z.enum([...CLIP_ASPECT_RATIOS, "adaptive"])
        .describe(
            "adaptive (the default: follows the first reference image, " +
                "else the first video), 21:9, 16:9, 4:3, 1:1, 3:4 or 9:16. " +
                "At 1080p and 2k set 16:9 or 9:16.",
        )
        .optional(),
    prompt_enhancement: zPromptEnhancement.optional(),
    seed: zSeed.optional(),
    reference_images: z.array(zAssetUrl).max(9)
        .describe(
            'Up to 9 reference images (PNG or JPEG), each { "type": "url", ' +
                '"url": "https://..." }. The first two are free.',
        )
        .optional(),
    reference_videos: z.array(zAssetUrl).max(3)
        .describe(
            'Up to 3 reference videos, each { "type": "url", "url": ' +
                '"https://..." }. They share a 15-second budget, and the ' +
                "seconds HeyGen reads are billed.",
        )
        .optional(),
    reference_audio: z.array(zAssetUrl).max(3)
        .describe(
            'Up to 3 reference audio clips, each { "type": "url", "url": ' +
                '"https://..." }. Free.',
        )
        .optional(),
});
