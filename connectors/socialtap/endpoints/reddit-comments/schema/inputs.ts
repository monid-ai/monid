import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/reddit/comments` query parameters. */
export const zRedditCommentsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A Reddit post link on any reddit.com host (www, old, new, np, m, " +
            "sh): /r/<sub>/comments/<id>/<slug>, /comments/<id>, " +
            "/user/<name>/comments/<id>, /gallery/<id>, /video/<id>, " +
            "/r/<sub>/s/<code>, redd.it/<id>, v.redd.it/<id>; or a post ID " +
            "(t3_ optional). A comment's permalink " +
            "(/comments/<id>/comment/<comment id>) lists that comment and " +
            "its replies, walked by the same replies rule.",
    ),
    sort: z.enum([
        "relevance",
        "newest",
        "oldest",
        "popular",
        "controversial",
        "qa",
    ]).describe(
        "Order of the results. relevance: the post's own order, Best " +
            "unless its moderators set another (many AMAs use Q&A). popular: " +
            "Top. controversial: most evenly divided votes first. qa: " +
            "comments the post's author answered first. Default: relevance.",
    ).optional(),
    replies: z.enum(["all", "shown"]).describe(
        'all: the whole tree, with the replies Reddit holds behind "more ' +
            'replies" links on the next pages, so a walk costs several times ' +
            "the pages. shown: only the replies Reddit shows; " +
            "more_replies_count counts the rest. Default: all.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(200),
    ...zCommonShape,
}).strict();
