import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokComment } from "../../schema/outputs.ts";
import { zVideoCommentsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comments (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Comments",
        summary:
            "$0.0005/call: public comments on a TikTok video with every field TikTok " +
            "returns, up to 50 per page.",
        description:
            "$0.0005 per call. Returns public comments on a TikTok video, up to 50 " +
            "per page. Each item is TikTok's full comment object, every field TikTok " +
            "returns: id, cid, text, create_time, digg_count (likes), " +
            "reply_comment_total, user (full user), aweme_id, comment_language and " +
            "the rest. TikTok's comment total is in meta.tiktok.total. Input: numeric " +
            "video_id or the video URL; optional count (1-50, default 30), cursor for " +
            "the next page, fields=clean for a compact shape. For replies to one " +
            "comment use unlimitedscrapers#tiktok/video/comment/replies.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted video returns 404 not_found, uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/video/comments" },
    input: { schema: { queryParams: zVideoCommentsQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokComment) },
});
