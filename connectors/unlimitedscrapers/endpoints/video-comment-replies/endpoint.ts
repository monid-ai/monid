import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVideoCommentRepliesQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comment/replies — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Comment Replies",
        summary: "$0.0005/call: replies to one comment on a TikTok video.",
        description:
            "$0.0005 per call. Returns the replies to one comment on a " +
            "TikTok video, up to 50 per page. Each reply has id, text, " +
            "create_time, likes, reply_count, author, video_id, is_pinned " +
            "and language. Input: the video's numeric video_id or URL, " +
            "plus comment_id (the comment's id from " +
            "unlimitedscrapers#tiktok/video/comments, where reply_count " +
            "says how many replies exist); optional count (1-50, default " +
            "30) and cursor.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/video/comment/replies" },
    input: { schema: { queryParams: zVideoCommentRepliesQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
