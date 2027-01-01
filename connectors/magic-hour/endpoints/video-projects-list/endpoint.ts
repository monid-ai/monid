import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";

export default defineEndpoint({
    meta: {
        displayName: "Magic Hour List video projects",
        summary: "List video projects",
        description:
            "List video projects for the authenticated Magic Hour account, newest first. Use a project ID to get its download URLs. For the next page, pass next_cursor as cursor.",
        docsUrl: "https://docs.magichour.ai/api-reference/overview",
        categories: ["video-generation"],
    },
    endpoint: "/v1/video-projects",
    request: { method: "GET", path: "/v1/video-projects" },
    input: {
        schema: {
            queryParams: z.object({
                status: z.enum([
                    "draft",
                    "queued",
                    "rendering",
                    "complete",
                    "error",
                    "canceled",
                ]).optional(),
                limit: z.number().int().min(1).max(100).optional(),
                cursor: z.string().min(1).optional(),
            }).strict(),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
        consolidate: ({ data }) => ({ credits: {}, output: data.output }),
    },
});
