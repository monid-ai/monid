import { z } from "zod";

/** `GET /reddit/search/subreddits` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditSearchSubredditsQueryParams = z.object({
    query: z.string().min(1).max(256),
    after: z.string().regex(new RegExp("^t[1-6]_[a-z0-9]{1,12}$")).optional(),
    limit: z.number().int().min(1).max(100).optional(),
}).strict();
