import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Estimate video credits",
        summary: "Estimate video credits",
        description:
            "Estimate Magic Hour credits for a video request. Supply model and resolution for UGC ads, and resolution for audio-to-video and video upscaling. For image-to-video and text-to-video, reuse the returned model and resolution to keep the same settings.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["video-generation"],
    },
    endpoint: "/v1/estimate/video",
    request: { method: "GET", path: "/v1/estimate/video" },
    input: {
        schema: {
            queryParams: z.object({
                tool: z.enum([
                    "image-to-video",
                    "text-to-video",
                    "ai-ugc-ad",
                    "ai-video-editor",
                    "character-replace",
                    "audio-to-video",
                    "ai-video-translator",
                    "ai-video-upscaler",
                    "face-swap",
                    "auto-subtitle-generator",
                ]),
                end_seconds: z.number(),
                start_seconds: z.number().optional(),
                model: z.string().optional(),
                resolution: z.string().optional(),
                audio: z.boolean().optional(),
                has_references: z.boolean().optional(),
                mode: z.enum(["replace", "animate"]).optional(),
                has_video_reference: z.boolean().optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
