import { defineEndpoint } from "@shared/core";
import { zObjectOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zVideoQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video",
        summary:
            "$0.0005/call: one TikTok video with every field TikTok returns (play and " +
            "download URLs, stats, author, music), by video_id or URL.",
        description:
            "$0.0005 per call. Returns one TikTok video or photo post: TikTok's full " +
            "post object, every field TikTok returns: id, url, aweme_id, desc " +
            "(caption), create_time, statistics {play_count, digg_count, " +
            "comment_count, share_count, collect_count}, author (full user), music " +
            "(full sound), video {duration, play_addr, download_addr, cover, " +
            "bit_rate}, text_extra (hashtags and mentions), plus location, ad and AI " +
            "labels, duet/stitch settings, captions and the rest. Input: numeric " +
            "video_id or the full video URL (vm.tiktok.com short links work); " +
            "fields=clean for a compact shape. For its comments use " +
            "unlimitedscrapers#tiktok/video/comments; for a creator's videos use " +
            "unlimitedscrapers#tiktok/user/posts.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted, private or otherwise unavailable video returns 404 not_found, " +
            "uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/video" },
    input: { schema: { queryParams: zVideoQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zObjectOutput(zTikTokPost) },
});
