import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVideoQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/video — 5 credits ($0.0005) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video",
        summary:
            "$0.0005/call: one TikTok video's caption, stats, author and " +
            "music, by video_id or URL.",
        description:
            "$0.0005 per call. Returns one TikTok video: id, caption " +
            "(desc), create_time, stats {views, likes, comments, shares, " +
            "saves}, author {user_id, username, nickname, sec_uid, " +
            "verified, avatar}, music {id, title, author}, hashtags, " +
            "duration_ms, cover, is_pinned, region and url. Input: " +
            "numeric video_id or the full video URL (vm.tiktok.com short " +
            "links work). For its comments use " +
            "unlimitedscrapers#tiktok/video/comments; for a creator's " +
            "videos use unlimitedscrapers#tiktok/user/posts.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send video_id or url; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/video" },
    input: { schema: { queryParams: zVideoQueryParams } },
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
