import { z } from "zod";

/** `GET /tiktok/user/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokUserPostsQueryParams = z.object({
    unique_id: z.string().min(1).max(255).describe(
        "One of unique_id or user_id is required. TikTok username, with or without @.",
    ).optional(),
    user_id: z.string().min(1).max(100).describe(
        "One of unique_id or user_id is required. Numeric TikTok user ID.",
    ).optional(),
    count: z.number().int().min(1).max(35).describe(
        "Number of posts to return.",
    ).optional(),
    cursor: z.string().max(100).describe(
        "Pagination cursor for fetching the next page of results.",
    ).optional(),
}).strict();
