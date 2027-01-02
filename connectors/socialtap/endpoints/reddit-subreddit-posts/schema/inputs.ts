import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/reddit/subreddit_posts` query parameters. */
export const zRedditSubredditPostsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "The subreddit: a link on any reddit.com host (www, old, new, np, " +
            "m, sh) from any tab, r/<name> or its name, in any case. Also " +
            "r/popular, whose first page is short. r/all returns " +
            "invalid_input: Reddit shows it only signed in, so use " +
            "r/popular.",
    ),
    sort: z.enum([
        "best",
        "hot",
        "newest",
        "popular",
        "rising",
        "controversial",
    ]).describe(
        "Order of the results. best: Reddit's own ranking. popular: " +
            "Reddit's Top. A link's tab (/top/?t=week) doesn't set the " +
            "order. Default: best.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. On popular and controversial, " +
            "since also picks Reddit's time filter (past hour, day, week, " +
            "month or year), the narrowest that covers it, so the ranking " +
            "counts that span. Without since: all time.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(25),
    ...zCommonShape,
}).strict();
