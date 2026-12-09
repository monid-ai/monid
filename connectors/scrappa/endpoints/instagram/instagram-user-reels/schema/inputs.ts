import { z } from "zod";

/** `GET /instagram/user/reels` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zInstagramUserReelsQueryParams = z.object({
    username: z.string().min(1).max(30).regex(new RegExp("^@?[a-zA-Z0-9._]+$"))
        .describe(
            "One of username or user_id is required. Instagram username (without @). Required when user_id is not provided.",
        ).optional(),
    user_id: z.string().max(30).regex(new RegExp("^\\d+$")).describe(
        "One of username or user_id is required. Numeric Instagram user ID. Required when username is not provided.",
    ).optional(),
    max_id: z.string().max(255).describe(
        "Pagination cursor from previous response (next_max_id)",
    ).optional(),
}).strict();
