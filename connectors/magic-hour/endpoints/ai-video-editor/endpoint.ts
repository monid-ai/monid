import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";

// API schema: Magic Hour OpenAPI at 2e0bbe9; price inputs: see the provider.ts header.
export default defineEndpoint({
    meta: {
        displayName: "Magic Hour AI Video Editor",
        summary: "AI Video Editor",
        description:
            "AI Video Editor. Choose an explicit model and resolution for a credit estimate. Supported duration and output resolution depend on the model and plan. Monid submits once, polls the corresponding project to completion and returns project metadata with expiring download URLs. Save outputs promptly. Upload local media through /v1/files/upload-urls and use its file_path; direct asset URLs are accepted where documented.",
        docsUrl: "https://docs.magichour.ai/api-reference",
        categories: ["video-generation"],
        notes: [
            "Magic Hour validates each model’s resolution, duration and reference limits.",
        ],
    },
    request: { method: "POST", path: "/v1/ai-video-editor" },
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
                        )
                        .optional(),
                    end_seconds: z
                        .number()
                        .min(0.1)
                        .describe(
                            "End time of your clip in seconds. Must be greater than `start_seconds`. Allowed duration depends on model: `gemini-omni-1.2`: 3-15s, `wan-3.0`: 2-15s, `happywan`: 2-44s, `ltx-2.5`: 0.5-60s (30s at 1080p), `kling-4.0`: 3-30s.",
                        ),
                    model: z.enum([
                        "gemini-omni-1.1",
                        "gemini-omni-1.2",
                        "happywan",
                        "kling-4.0",
                        "wan-3.0",
                        "ltx-2.5",
                        "gemini-omni",
                        "ltx-2.3",
                    ]),
                    resolution: z.enum(["360p", "480p", "720p", "1080p", "4k"]),
                    style: z
                        .object({
                            prompt: z
                                .string()
                                .min(1)
                                .describe("The prompt used to edit the video."),
                        })
                        .strict(),
                    references: z.array(
                        z.object({
                            name: z.string().regex(/^[A-Za-z][\w-]*$/),
                            file_path: z.string().min(1),
                        }).strict(),
                    ).max(10).optional(),
                    assets: z
                        .object({
                            video_file_path: z
                                .string()
                                .min(1)
                                .describe(
                                    "The video to edit. This value is either\n- a direct URL to the media file\n- `file_path` field from the response of the [upload urls API](https://docs.magichour.ai/api-reference/files/generate-asset-upload-urls).\n\nSee the [file upload guide](https://docs.magichour.ai/api-reference/files/generate-asset-upload-urls#input-file) for details.\n",
                                ),
                        })
                        .strict()
                        .describe("Provide the assets for video editing."),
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
            const { model, resolution, end_seconds, start_seconds } =
                data.input.body;
            const duration = Math.max(0, end_seconds - (start_seconds ?? 0));
            const index = {
                "360p": 0,
                "480p": 1,
                "720p": 2,
                "1080p": 3,
                "4k": 4,
            }[resolution];
            const rates = {
                "gemini-omni-1.1": [2, 0, 6, 8, 16],
                "gemini-omni-1.2": [2.25, 0, 4, 5.25, 9],
                "happywan": [0, 5, 10, 20, 0],
                "kling-4.0": [0, 0, 110 / 24, 165 / 24, 0],
                "wan-3.0": [0, 3, 6, 11.25, 0],
                "ltx-2.5": [0, 1, 2, 3, 0],
            };
            const pricedModel = model === "gemini-omni"
                ? "gemini-omni-1.2"
                : model === "ltx-2.3"
                ? "ltx-2.5"
                : model;
            const frames = Math.max(10, Math.ceil(duration * 24 - 1e-10));
            return {
                counts: {
                    CREDIT: Math.floor(frames * rates[pricedModel][index]),
                },
            };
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
