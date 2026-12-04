import { z } from "zod";

/** Mirrors `GET /v1/reddit/subreddits/{name}/posts` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsRedditRedditSubredditPostsPathParams = z.object({
    name: z.string().min(1).max(64).describe(
        'Subreddit name, with or without "r/". "all" and "popular" also work for posts.',
    ),
}).strict();

export const zGsRedditRedditSubredditPostsQueryParams = z.object({
    sort: z.enum(["hot", "new", "top", "rising", "controversial", "best"])
        .describe("Listing order. Default hot.").optional(),
    t: z.enum(["hour", "day", "week", "month", "year", "all"]).describe(
        "Time window for top and controversial. Default day.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Items per page, 1 to 100. Default 25.",
    ).optional(),
    after: z.string().max(32).describe(
        "Cursor: the previous page's `data.after`. Omit for the first page.",
    ).optional(),
}).strict();
