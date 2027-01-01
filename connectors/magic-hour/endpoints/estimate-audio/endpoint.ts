import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour Estimate audio credits",
        summary: "Estimate audio credits",
        description:
            "Estimate Magic Hour credits for an audio request. Use character_count for speech or voice cloning, and duration in seconds for music.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["speech"],
    },
    endpoint: "/v1/estimate/audio",
    request: { method: "GET", path: "/v1/estimate/audio" },
    input: {
        schema: {
            queryParams: z.object({
                tool: z.enum([
                    "ai-voice-generator",
                    "ai-voice-cloner",
                    "ai-music-generator",
                ]),
                character_count: z.number().int().min(1).max(10_000).optional(),
                duration: z.number().int().min(15).max(300).optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
