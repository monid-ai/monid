import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/comments` query parameters. */
export const zYoutubeCommentsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A YouTube video, short or live link (youtube.com/watch?v=<id>, " +
            "youtu.be/<id>, /shorts/<id>, /live/<id>, /embed/<id>, /v/<id>, " +
            "/e/<id>, an attribution_link; m., music., gaming. or " +
            "youtube-nocookie.com hosts) or an 11-character video ID.",
    ),
    sort: z.enum(["newest", "popular"]).describe(
        "Order of the results. newest: newest first, with the comments Top " +
            "holds back as possible spam. popular: YouTube's Top comments " +
            "ranking. Either way the video's pinned comment comes first. " +
            "Default: newest.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. YouTube dates comments by a " +
            'relative label ("2 days ago"), so comments up to one label unit ' +
            "older can come back.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(20),
    ...zCommonShape,
}).strict();
