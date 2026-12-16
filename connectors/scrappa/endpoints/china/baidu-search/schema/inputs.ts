import { z } from "zod";

/** `GET /baidu/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zBaiduSearchQueryParams = z.object({
    query: z.string().min(1).max(500).describe("Search query."),
    page: z.number().int().min(1).max(50).describe(
        "Page number from 1 to 50. Default: 1.",
    ).optional(),
    limit: z.number().int().min(1).max(50).describe(
        "Results requested per page from 1 to 50. Default: 10.",
    ).optional(),
}).strict();
