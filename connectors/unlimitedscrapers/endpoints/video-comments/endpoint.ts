import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVideoCommentsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video/comments — 5 credits ($0.0005) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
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
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0005",
            consumes: { credit: "default", amount: 5 },
        },
    },
});
