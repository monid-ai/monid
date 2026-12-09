import { z } from "zod";

/** `GET /instagram/user/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zInstagramUserPostsQueryParams = z.object({
    username: z.string().min(1).max(30).regex(new RegExp("^@?[a-zA-Z0-9._-]+$"))
        .describe("Instagram username (without @)"),
    max_id: z.string().describe(
        "Pagination cursor from previous response (next_max_id)",
    ).optional(),
}).strict();
