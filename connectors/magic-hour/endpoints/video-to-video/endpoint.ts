import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";

// Input schema: Magic Hour public OpenAPI, 2026-10-09; concrete settings pin pricing.
export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Video-to-Video",
        summary: "Video-to-Video",
        description:
            "Video-to-Video. The initial estimate assumes 30 FPS for FULL or 15 FPS for HALF; final charges use the actual rendered FPS. Monid submits once, polls the corresponding project to completion and returns project metadata with expiring download URLs. Save outputs promptly. Upload local media through /v1/files/upload-urls and use its file_path; direct asset URLs are accepted where documented.",
        docsUrl: "https://docs.magichour.ai/api-reference",
        categories: ["video-generation"],
        notes: [
            "Magic Hour validates that the end time exceeds the start time.",
        ],
    },
    request: { method: "POST", path: "/v1/video-to-video" },
    input: {
        schema: {
            body: z
                .object({
                    name: z
                        .string()
                        .describe(
                            "Give your video a custom name for easy identification.",
                        )
                        .optional(),
                    start_seconds: z
                        .number()
                        .min(0)
                        .describe(
                            "Start time of your clip (seconds). Must be ≥ 0.",
                        ),
                    end_seconds: z
                        .number()
                        .min(0.1)
                        .describe(
                            "End time of your clip (seconds). Must be greater than start_seconds.",
                        ),
                    width: z.number().int().nullable().optional(),
                    height: z.number().int().nullable().optional(),
                    fps: z.number().min(1).optional(),
                    fps_resolution: z
                        .enum(["FULL", "HALF"])
                        .describe(
                            "Determines whether the resulting video will have the same frame per second as the original video, or half.\n* `FULL` - the result video will have the same FPS as the input video\n* `HALF` - the result video will have half the FPS as the input video",
                        )
                        .optional(),
                    style: z
                        .object({
                            art_style: z.string().min(1),
                            version: z
                                .enum(["v1", "v2", "v3", "default"])
                                .describe(
                                    "* `v1` - more detail, closer prompt adherence, and frame-by-frame previews.\n* `v2` - faster, more consistent, and less noisy.\n* `v3` - use a caller-supplied reference image, source width and height.\n* `default` - use the default version for the selected art style.",
                                )
                                .optional(),
                            prompt_type: z
                                .enum(["default", "custom", "append_default"])
                                .describe(
                                    "* `default` - Use the default recommended prompt for the art style.\n* `custom` - Only use the prompt passed in the API. Note: for v1, lora prompt will still be auto added to apply the art style properly.\n* `append_default` - Add the default recommended prompt to the end of the prompt passed in the API.",
                                )
                                .optional(),
                            prompt: z
                                .string()
                                .nullable()
                                .describe(
                                    "The prompt used for the video. Prompt is required if `prompt_type` is `custom` or `append_default`. If `prompt_type` is `default`, then the `prompt` value passed will be ignored.",
                                )
                                .optional(),
                            model: z
                                .enum([
                                    "Dreamshaper",
                                    "Absolute Reality",
                                    "Flat 2D Anime",
                                    "Soft Anime",
                                    "Kaywaii",
                                    "Western Anime",
                                    "3D Anime",
                                    "Default",
                                    "default",
                                ])
                                .describe(
                                    "* `Dreamshaper` - a good all-around model that works for both animations as well as realism.\n* `Absolute Reality` - better at realism, but you'll often get similar results with Dreamshaper as well.\n* `Flat 2D Anime` - best for a flat illustration style that's common in most anime.\n* `default` - use the default recommended model for the selected art style.",
                                )
                                .optional(),
                        })
                        .strict(),
                    assets: z
                        .object({
                            video_source: z
                                .enum(["file", "youtube"])
                                .describe("Choose your video source."),
                            video_file_path: z
                                .string()
                                .describe(
                                    "Your video file. Required if `video_source` is `file`. This value is either\n- a direct URL to the media file\n- `file_path` field from the response of the [upload urls API](https://docs.magichour.ai/api-reference/files/generate-asset-upload-urls).\n\nSee the [file upload guide](https://docs.magichour.ai/api-reference/files/generate-asset-upload-urls#input-file) for details.\n",
                                )
                                .optional(),
                            initial_image_path: z.string().min(1).optional()
                                .describe(
                                    "An uploaded or owned image path, required for v3.",
                                ),
                            youtube_url: z
                                .string()
                                .describe(
                                    "YouTube URL (required if `video_source` is `youtube`).",
                                )
                                .optional(),
                        })
                        .strict()
                        .describe(
                            "Provide the assets for video-to-video. For video, The `video_source` field determines whether `video_file_path` or `youtube_url` field is used",
                        ),
                })
                .strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => {
            const {
                start_seconds,
                end_seconds,
                fps,
                fps_resolution,
                style,
                assets,
            } = data.input.body;
            const duration = end_seconds - start_seconds;
            const fullRate = fps_resolution === "FULL";
            const legacyFps = fullRate ? 30 : 7.5;
            const sourceFps = fps ?? 30;
            const v3Fps = fullRate ? sourceFps : Math.round(sourceFps * 5) / 10;
            const explicitV3 = style.version === "v3";
            const defaultVersion = style.version === undefined ||
                style.version === "default";
            const estimatedFps = explicitV3
                ? v3Fps
                : defaultVersion && assets.initial_image_path
                ? Math.max(legacyFps, v3Fps)
                : legacyFps;
            const exactFrames = duration * estimatedFps;
            const roundedFrames = Math.round(exactFrames);
            const frames = Math.abs(exactFrames - roundedFrames) < 1e-8
                ? roundedFrames
                : Math.ceil(exactFrames);
            return { counts: { CREDIT: Math.max(10, frames) * 2 } };
        },
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT: utils.json.optionalGet(data.output, "$.status") ===
                        "complete"
                    ? (utils.json.optionalNum(
                        data.output,
                        "$.credits_charged",
                    ) ?? 0)
                    : 0,
            },
        }),
    },
});
