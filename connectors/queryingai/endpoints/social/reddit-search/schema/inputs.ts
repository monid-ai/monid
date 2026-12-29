import { z } from "zod";

/** querying.ai POST /v1/social/reddit/search request body mirror. */
export const zRedditSearchBody = z.strictObject({
    query: z.string().min(1).max(500).regex(/[\p{L}\p{N}]/u).describe(
        "Search query string (1–500 characters; must contain at least one letter or digit).",
    ),
    subreddit: z.string().min(2).max(200).optional().describe(
        "Optional subreddit name (with or without r/) or subreddit URL to scope the search.",
    ),
    sort: z.enum(["relevance", "hot", "top", "new", "comments"]).optional()
        .describe("Result sort order (default relevance)."),
    timeRange: z.enum(["hour", "day", "week", "month", "year", "all"])
        .optional().describe("Time window filter (default all)."),
    limit: z.number().int().min(1).max(100).optional().describe(
        "Maximum posts to return (1–100; default 25). Flat 0.5 credits at any limit.",
    ),
});
