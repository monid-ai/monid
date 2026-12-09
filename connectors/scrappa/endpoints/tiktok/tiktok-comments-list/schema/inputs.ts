import { z } from "zod";

/** `GET /tiktok/comments/list` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokCommentsListQueryParams = z.object({
    url: z.string().min(1).max(500).describe("TikTok video URL."),
    count: z.number().int().min(1).max(50).describe(
        "Number of comments to return (1-50, default 20). TikTok serves pages of at least 2, so count 1 returns 2 items.",
    ).optional(),
    /** TikTok returns `cursor` as an integer but reads it as a query
     *  string, so the integer is the same wire value and passes back
     *  unchanged. */
    cursor: z.union([z.string().max(100), z.number().int().min(0)]).describe(
        "Pagination cursor.",
    ).optional(),
}).strict();
