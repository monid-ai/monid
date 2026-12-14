import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokPost } from "../../schema/outputs.ts";
import { zHashtagVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag/videos (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Videos",
        summary:
            "$0.0005/call: TikTok videos under a hashtag with every field TikTok " +
            "returns, up to 50 per page.",
        description:
            "$0.0005 per call. Returns TikTok videos under a hashtag, up to 50 per " +
            "page. Each item is TikTok's full post object, every field TikTok " +
            "returns: id, url, aweme_id, desc (caption), create_time, statistics " +
            "{play_count, digg_count, comment_count, share_count, collect_count}, " +
            "author (full user), music (full sound), video {duration, play_addr, " +
            "download_addr, cover, bit_rate}, text_extra (hashtags and mentions), " +
            "plus location, ad and AI labels, duet/stitch settings, captions and the " +
            "rest. Input: hashtag name (without #) or numeric ch_id; optional count " +
            "(1-50, default 30), cursor for the next page, fields=clean for a compact " +
            "shape. For the hashtag's view and use counts use " +
            "unlimitedscrapers#tiktok/hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send hashtag or ch_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A hashtag name must match exactly (case-insensitive); with no exact " +
            "match the call returns 404 not_found, uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag/videos" },
    input: { schema: { queryParams: zHashtagVideosQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokPost) },
});
