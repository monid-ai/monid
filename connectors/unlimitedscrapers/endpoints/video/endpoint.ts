import { defineEndpoint } from "@shared/core";
import { zObjectOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zVideoQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video",
        summary: "One TikTok video with every field TikTok returns (play and " +
            "download URLs, stats, author, music), by video_id or URL.",
        description: "Returns one TikTok video or photo post: TikTok's full " +
            "post object, every field TikTok returns: id, url, aweme_id, desc " +
            "(caption), create_time, statistics {play_count, digg_count, " +
            "comment_count, share_count, collect_count}, author (full user), music " +
            "(full sound), video {duration, play_addr, download_addr, cover, " +
            "bit_rate}, text_extra (hashtags and mentions), plus location, ad and AI " +
            "labels, duet/stitch settings, captions and the rest. Input: numeric " +
            "video_id or the full video URL (vm.tiktok.com short links work); " +
            "fields=clean for a compact shape. For its comments use " +
            "unlimitedscrapers#tiktok/comments; for a creator's videos use " +
            "unlimitedscrapers#tiktok/profile-videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted, private or otherwise unavailable video is a billed call with " +
            "data null (post_deleted or post_unavailable).",
        ],
    },
    endpoint: "/tiktok/video",
    request: { method: "GET", path: "/tiktok/video" },
    input: { schema: { queryParams: zVideoQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zObjectOutput(zTikTokPost) },
});
