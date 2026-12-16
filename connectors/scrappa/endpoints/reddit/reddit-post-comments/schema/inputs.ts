import { z } from "zod";

/** `GET /reddit/post/comments` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditPostCommentsQueryParams = z.object({
    id: z.string().min(1).max(300).describe("One of id or cursor is required.")
        .optional(),
    sort: z.enum(["confidence", "top", "new", "controversial", "old", "qa"])
        .optional(),
    cursor: z.string().min(1).max(4000).describe(
        "One of id or cursor is required.",
    )
        .optional(),
}).strict();
