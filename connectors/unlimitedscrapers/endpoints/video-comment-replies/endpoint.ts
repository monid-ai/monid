import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokComment } from "../../schema/outputs.ts";
import { zVideoCommentRepliesQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comment/replies (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Comment Replies",
        summary: "Replies to one comment on a TikTok video, with every field " +
            "TikTok returns.",
        description: "Returns the replies to one comment on a TikTok video, " +
            "up to 50 per page. Each item is TikTok's full comment object, every " +
            "field TikTok returns: id, cid, text, create_time, digg_count (likes), " +
            "reply_comment_total, user (full user), aweme_id, comment_language and " +
            "the rest. Input: the video's numeric video_id or URL, plus comment_id " +
            "(the comment's id from unlimitedscrapers#tiktok/comments, where " +
            "reply_comment_total says how many replies exist); optional count (1-50, " +
            "default 30), cursor, fields=clean for a compact shape.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A deleted video or parent comment is a billed call with no data " +
            "(post_deleted, post_unavailable or comment_deleted); an empty page " +
            "without such a flag means the comment exists but its replies are hidden " +
            "or removed.",
        ],
    },
    endpoint: "/tiktok/comment-replies",
    request: { method: "GET", path: "/tiktok/video/comment/replies" },
    input: { schema: { queryParams: zVideoCommentRepliesQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokComment) },
});
