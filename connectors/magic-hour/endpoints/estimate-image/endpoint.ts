import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Estimate image credits",
        summary: "Estimate image credits",
        description:
            "Estimate Magic Hour credits for an image request. Pass resolution for body swap and scale_factor for image upscaling. This does not validate account access or price the request in Monid.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["image-generation"],
    },
    endpoint: "/v1/estimate/image",
    request: { method: "GET", path: "/v1/estimate/image" },
    input: {
        schema: {
            queryParams: z.object({
                tool: z.enum([
                    "ai-image-generator",
                    "ai-image-editor",
                    "ai-image-upscaler",
                    "body-swap",
                    "head-swap",
                    "face-swap-photo",
                    "ai-clothes-changer",
                    "ai-face-editor",
                    "ai-gif-generator",
                    "ai-headshot-generator",
                    "ai-meme-generator",
                    "ai-qr-code-generator",
                    "image-background-remover",
                    "photo-colorizer",
                ]),
                model: z.string().optional(),
                resolution: z.string().optional(),
                image_count: z.number().int().optional(),
                scale_factor: z.number().optional(),
                mode: z.string().optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
