import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/search_posts` query parameters. */
export const zYoutubeSearchPostsQueryParams = z.object({
    query: z.string().max(500).describe(
        "Words or a phrase, matched by YouTube's search as on youtube.com, " +
            "in any language. YouTube's operators pass through: \"exact " +
            'phrase", intitle:word, -word, #hashtag.',
    ),
    kind: z.enum(["all", "video", "short", "live"]).describe(
        "all: YouTube's result list without its shelves, such as rows of " +
            "shorts (use short for those). video: YouTube's Videos filter. " +
            "short: shorts, with rounded view counts and no verification " +
            "badge. live: streams on air now. platform_type tells results " +
            "apart. Default: all.",
    ).optional(),
    duration: z.enum(["short", "medium", "long"]).describe(
        "Only videos of this length, by YouTube's Duration filter: short " +
            "is under 3 minutes, medium 3 to 20, long over 20. Returns no " +
            "shorts or streams, so not with kind short or live.",
    ).optional(),
    author: z.string().max(512).describe(
        "Only this channel's videos, as its Search tab finds them: a " +
            "handle, any channel link or a UC… channel ID. Not with kind, " +
            "duration or sort=popular: a channel's search has its own order, " +
            "no filters.",
    ).optional(),
    sort: z.enum(["relevance", "popular"]).describe(
        "Order of the results. relevance: YouTube's best match. popular: " +
            "its Popularity ranking, roughly most viewed first. Default: " +
            "relevance.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. Keeps streams on air and " +
            "results whose upload label overlaps the window. A since in the " +
            "past year also sets YouTube's Upload date filter, so fewer " +
            "pages are fetched.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(30),
    ...zCommonShape,
}).strict();
