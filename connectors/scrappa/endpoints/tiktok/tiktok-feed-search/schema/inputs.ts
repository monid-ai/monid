import { z } from "zod";

/** `GET /tiktok/feed/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokFeedSearchQueryParams = z.object({
    keywords: z.string().max(255).describe("Feed search keywords."),
    count: z.number().int().min(1).max(30).describe(
        "Number of results to return.",
    ).optional(),
    cursor: z.string().max(100).describe(
        "Pagination cursor for continuing a previous feed search.",
    ).optional(),
    region: z.string().max(10).describe(
        "Optional region code such as US or JP.",
    ).optional(),
    publish_time: z.number().int().min(0).describe(
        "Optional publish-time filter supported by the upstream.",
    ).optional(),
    sort_type: z.number().int().min(0).describe(
        "Optional upstream sort type value for feed search ordering.",
    ).optional(),
}).strict();
