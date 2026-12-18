import { z } from "zod";

/** Mirrors `GET /v1/reddit/search/posts` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsRedditRedditSearchPostsQueryParams = z.object({
    q: z.string().min(1).max(512).describe("Search query."),
    subreddit: z.string().max(64).describe("Search only this subreddit.")
        .optional(),
    sort: z.enum(["relevance", "new", "top", "comments", "hot"]).describe(
        "Result order. Default relevance.",
    ).optional(),
    t: z.enum(["hour", "day", "week", "month", "year", "all"]).describe(
        "Time window for top and controversial. Default day.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Items per page, 1 to 100. Default 25.",
    ).optional(),
    after: z.string().max(32).describe(
        "Cursor: the previous page's `data.after`. Omit for the first page.",
    ).optional(),
    min_score: z.number().int().min(0).describe(
        "Keep posts with at least this score.",
    ).optional(),
    max_score: z.number().int().min(0).describe(
        "Keep posts with at most this score.",
    ).optional(),
    min_comments: z.number().int().min(0).describe(
        "Keep posts with at least this many comments.",
    ).optional(),
    max_comments: z.number().int().min(0).describe(
        "Keep posts with at most this many comments.",
    ).optional(),
    is_self: z.enum(["true", "false"]).describe(
        "true: text posts only; false: link and media posts only.",
    ).optional(),
    is_video: z.enum(["true", "false"]).describe(
        "true: video posts only; false: no video posts.",
    ).optional(),
    spoiler: z.enum(["true", "false"]).describe(
        "Keep posts with (true) or without (false) a spoiler tag.",
    ).optional(),
    locked: z.enum(["true", "false"]).describe(
        "Keep locked (true) or open (false) posts.",
    ).optional(),
    stickied: z.enum(["true", "false"]).describe(
        "Keep pinned (true) or unpinned (false) posts.",
    ).optional(),
    match: z.enum(["any", "exact"]).describe(
        "exact: keep posts whose title or text contains the query as a whole phrase (case-insensitive); any (default) is Reddit's own matching.",
    ).optional(),
}).strict();
