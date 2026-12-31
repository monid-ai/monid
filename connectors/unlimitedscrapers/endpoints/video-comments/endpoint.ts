import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListOutput, zTikTokComment } from "../../schema/outputs.ts";
import { zVideoCommentsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comments (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Comments",
        summary: "Public comments on a TikTok video with every field TikTok " +
            "returns, up to 50 per page.",
        description: "Returns public comments on a TikTok video, up to 50 " +
            "per page. Each item is TikTok's full comment object, every field TikTok " +
            "returns: id, cid, text, create_time, digg_count (likes), " +
            "reply_comment_total, user (full user), aweme_id, comment_language and " +
            "the rest. TikTok's comment total is in meta.tiktok.total. Input: numeric " +
            "video_id or the video URL; optional count (1-50, default 30), cursor for " +
            "the next page, fields=clean for a compact shape. For replies to one " +
            "comment use unlimitedscrapers#tiktok/comment-replies.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted or unavailable video is a billed call with no data " +
            "(post_deleted or post_unavailable).",
        ],
    },
    endpoint: "/tiktok/comments",
    request: { method: "GET", path: "/tiktok/video/comments" },
    input: { schema: { queryParams: zVideoCommentsQueryParams } },
    /** The vendor's rate for this endpoint; the rest settle the provider's. */
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.000395 },
        },
    },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokComment) },
});
