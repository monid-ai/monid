import { z } from "zod";

/** `GET /reddit/subreddit` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditSubredditQueryParams = z.object({
    subreddit: z.string().regex(new RegExp("^[A-Za-z0-9_]{2,21}$")),
    rules: z.boolean().optional(),
}).strict();
