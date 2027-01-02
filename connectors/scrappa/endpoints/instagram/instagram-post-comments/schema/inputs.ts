import { z } from "zod";

/** `GET /instagram/post/comments` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zInstagramPostCommentsQueryParams = z.object({
    shortcode: z.string().min(5).max(20).regex(new RegExp("^[A-Za-z0-9_-]+$"))
        .describe("Instagram post/reel shortcode (from the /p/ or /reel/ URL)"),
    max_id: z.string().max(500).describe(
        "Pagination cursor from previous response (next_max_id)",
    ).optional(),
}).strict();
