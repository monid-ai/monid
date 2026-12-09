import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMusicVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music/videos — 5 credits ($0.0005) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Music Videos",
        summary:
            "$0.0005/call: TikTok videos that use a song, about 12-14 per " +
            "page.",
        description:
            "$0.0005 per call. Returns TikTok videos that use a song, " +
            "about 12-14 per page, each with id, caption (desc), " +
            "create_time, stats {views, likes, comments, shares, saves}, " +
            "author {user_id, username, nickname, sec_uid, verified, " +
            "avatar}, music {id, title, author}, hashtags, duration_ms, " +
            "cover, is_pinned, region and url. Input: numeric music_id (a " +
            "video's music.id); optional cursor for the next page. For " +
            "the song's own details use unlimitedscrapers#tiktok/music.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
    },
    request: { method: "GET", path: "/tiktok/music/videos" },
    input: { schema: { queryParams: zMusicVideosQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0005",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
