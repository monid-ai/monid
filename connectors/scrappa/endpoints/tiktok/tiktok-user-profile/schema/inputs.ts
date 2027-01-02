import { z } from "zod";

/** `GET /tiktok/user/profile` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokUserProfileQueryParams = z.object({
    unique_id: z.string().min(1).max(255).describe(
        "One of unique_id or user_id is required. TikTok username, with or without @.",
    ).optional(),
    user_id: z.string().min(1).max(100).describe(
        "One of unique_id or user_id is required. Numeric TikTok user ID.",
    ).optional(),
}).strict();
