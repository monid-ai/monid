import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zMusicVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/music/videos (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Music Videos",
        summary: "TikTok videos that use a sound, with every field TikTok " +
            "returns, about 12-14 per page.",
        description: "Returns TikTok videos whose sound is exactly music_id, " +
            "about 12-14 per page. Each item is TikTok's full post object, every " +
            "field TikTok returns: id, url, aweme_id, desc (caption), create_time, " +
            "statistics {play_count, digg_count, comment_count, share_count, " +
            "collect_count}, author (full user), music (full sound), video {duration, " +
            "play_addr, download_addr, cover, bit_rate}, text_extra (hashtags and " +
            "mentions), plus location, ad and AI labels, duet/stitch settings, " +
            "captions and the rest. Input: numeric music_id (a video's music.id_str) " +
            "or a tiktok.com/music/... URL; " +
            "optional cursor for the next page, include_similar=true for TikTok's " +
            "whole sound group (other sounds of the same song), fields=clean for a " +
            "compact shape. For the sound's own details use " +
            "unlimitedscrapers#tiktok/song.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Only videos using exactly this sound are returned unless " +
            "include_similar=true, so a page can hold fewer items, or none, while " +
            "has_more is true: keep paging.",
            "A sound that doesn't exist is a billed call that finds nothing " +
            "(music_not_found).",
        ],
    },
    endpoint: "/tiktok/song-videos",
    request: { method: "GET", path: "/tiktok/music/videos" },
    input: { schema: { queryParams: zMusicVideosQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokPost) },
});
