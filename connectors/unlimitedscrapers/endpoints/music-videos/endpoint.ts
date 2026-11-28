import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zMusicVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music/videos — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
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
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
