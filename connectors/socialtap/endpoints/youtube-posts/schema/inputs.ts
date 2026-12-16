import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/posts` query parameters. */
export const zYoutubePostsQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A YouTube channel: a handle (MrBeast, @MrBeast, in any case), a " +
            "channel link on any tab (youtube.com/@MrBeast/videos, " +
            "/channel/UC…, legacy /c/<name>, /user/<name>, /<name>; m. and " +
            "music. hosts), a UC… channel ID, or c/<name>, user/<name>, " +
            "vanity/<name>. A merged channel's old ID lists the channel it " +
            "became.",
    ),
    tab: z.enum(["videos", "shorts", "live"]).describe(
        "The channel tab to list. live: upcoming and live streams (no view " +
            "count) first, then past streams by when they streamed, so since " +
            "and until filter it instead of ending the walk.",
    ).optional(),
    sort: z.enum(["newest", "popular", "oldest"]).describe(
        "Order of the results. popular: most viewed first. Default: " +
            "newest.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. Beyond the newest 15 uploads, " +
            'published_at comes from a relative label ("3 weeks ago") and is ' +
            "compared by day: send a date. Uploads up to one label unit " +
            "older can come back. Not with tab=shorts.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC). Not with tab=shorts.",
    ).optional(),
    fill: z.enum(["true", "false"]).describe(
        "true reads each video on the page for its exact published_at, " +
            "views, likes, comments, description, length, category and tags, " +
            "at a higher price. One it can't read stays as listed, named in " +
            "a partial_data warning.",
    ).optional(),
    ...listShape(48),
    ...zCommonShape,
}).strict();
