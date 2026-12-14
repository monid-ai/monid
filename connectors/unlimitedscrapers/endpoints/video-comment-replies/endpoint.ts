import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokComment } from "../../schema/outputs.ts";
import { zVideoCommentRepliesQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comment/replies (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Comment Replies",
        summary:
            "$0.0005/call: replies to one comment on a TikTok video, with every field " +
            "TikTok returns.",
        description:
            "$0.0005 per call. Returns the replies to one comment on a TikTok video, " +
            "up to 50 per page. Each item is TikTok's full comment object, every " +
            "field TikTok returns: id, cid, text, create_time, digg_count (likes), " +
            "reply_comment_total, user (full user), aweme_id, comment_language and " +
            "the rest. Input: the video's numeric video_id or URL, plus comment_id " +
            "(the comment's id from unlimitedscrapers#tiktok/video/comments, where " +
            "reply_comment_total says how many replies exist); optional count (1-50, " +
            "default 30), cursor, fields=clean for a compact shape.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted video or parent comment returns 404 not_found, uncharged; an " +
            "empty page means the comment exists but its replies are hidden or " +
            "removed.",
        ],
    },
    request: { method: "GET", path: "/tiktok/video/comment/replies" },
    input: { schema: { queryParams: zVideoCommentRepliesQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokComment) },
});
