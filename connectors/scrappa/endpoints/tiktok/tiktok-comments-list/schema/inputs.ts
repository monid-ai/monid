import { z } from "zod";

/** `GET /tiktok/comments/list` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokCommentsListQueryParams = z.object({
    url: z.string().max(500).describe("TikTok video URL."),
    count: z.number().int().min(1).max(50).describe(
        "Number of comments to return (1-50, default 20). TikTok serves pages of at least 2, so count 1 returns 2 items.",
    ).optional(),
    cursor: z.string().max(100).describe("Pagination cursor.").optional(),
}).strict();
