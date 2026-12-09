import { z } from "zod";

/** `GET /reddit/subreddit/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditSubredditPostsQueryParams = z.object({
    subreddit: z.string().regex(new RegExp("^[A-Za-z0-9_]{2,21}$")),
    sort: z.enum(["hot", "new", "top", "rising", "controversial"]).optional(),
    t: z.enum(["hour", "day", "week", "month", "year", "all"]).optional(),
    after: z.string().regex(new RegExp("^t[1-6]_[a-z0-9]{1,12}$")).optional(),
    limit: z.number().int().min(1).max(100).optional(),
}).strict();
