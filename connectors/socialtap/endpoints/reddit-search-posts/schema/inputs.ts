import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/reddit/search_posts` query parameters. */
export const zRedditSearchPostsQueryParams = z.object({
    query: z.string().max(512).describe(
        "Words or a phrase, matched by Reddit's search against post titles " +
            'and text. Reddit\'s operators pass through: "exact phrase", ' +
            "subreddit:name, author:name, title:word, site:example.com, " +
            "self:yes, OR, NOT.",
    ),
    subreddit: z.string().max(256).describe(
        "Only posts in this subreddit: its name (golang), r/golang or its " +
            "link. Omit to search all of Reddit. A missing subreddit, or one " +
            "Reddit hides (banned, private), returns an empty page.",
    ).optional(),
    sort: z.enum(["relevance", "newest", "popular", "most_comments"]).describe(
        "Order of the results. relevance: Reddit's best match. popular: " +
            "Top, highest score first. most_comments: most comments first. " +
            "Default: relevance.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. since also picks Reddit's time " +
            "filter (past hour, day, week, month or year) when one covers " +
            "it, so fewer pages are fetched.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    media: z.enum(["image", "video", "carousel", "any"]).describe(
        "Only posts with media uploaded to Reddit: image (or GIF), video, " +
            "carousel (a gallery) or any. Not with site:, url: or self:yes " +
            "in query; find media on other sites with site: instead.",
    ).optional(),
    include_body: z.boolean().describe(
        "Also return each post's text and mentions and its exact type, at " +
            "the same price. Without it, text is null, mentions is in " +
            "unknown_fields and type comes from the preview, listed in " +
            "approximate_fields when unsure.",
    ).optional(),
    ...listShape(7),
    ...zCommonShape,
}).strict();
