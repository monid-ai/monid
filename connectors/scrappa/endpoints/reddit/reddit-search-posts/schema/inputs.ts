import { z } from "zod";

/** `GET /reddit/search/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditSearchPostsQueryParams = z.object({
    query: z.string().min(1).max(512),
    sort: z.enum(["relevance", "hot", "top", "new", "comments"]).optional(),
    t: z.enum(["hour", "day", "week", "month", "year", "all"]).optional(),
    subreddit: z.string().regex(new RegExp("^[A-Za-z0-9_]{2,21}$")).optional(),
    nsfw: z.boolean().optional(),
    after: z.string().regex(new RegExp("^t[1-6]_[a-z0-9]{1,12}$")).optional(),
    limit: z.number().int().min(1).max(100).optional(),
}).strict();
