import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVideoCommentsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comments — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Comments",
        summary: "$0.0005/call: public comments on a TikTok video, up to 50 " +
            "per page.",
        description:
            "$0.0005 per call. Returns public comments on a TikTok video, " +
            "up to 50 per page. Each comment has id, text, create_time, " +
            "likes, reply_count, author, video_id, is_pinned and " +
            "language. Input: numeric video_id or the video URL; optional " +
            "count (1-50, default 30) and cursor for the next page. For " +
            "replies to one comment use " +
            "unlimitedscrapers#tiktok/video/comment/replies.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/video/comments" },
    input: { schema: { queryParams: zVideoCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
