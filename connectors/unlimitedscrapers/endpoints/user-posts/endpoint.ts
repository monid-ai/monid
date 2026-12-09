import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/posts — 4 credits ($0.0004) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Posts",
        summary: "$0.0004/call: a TikTok creator's public videos, newest " +
            "first, by username or user_id.",
        description:
            "$0.0004 per call. Returns a TikTok creator's public videos, " +
            "newest first, up to 35 per page. Each video has id, caption " +
            "(desc), create_time, stats {views, likes, comments, shares, " +
            "saves}, author {user_id, username, nickname, sec_uid, " +
            "verified, avatar}, music {id, title, author}, hashtags, " +
            "duration_ms, cover, is_pinned, region and url. Input: " +
            "username (handle without @) or numeric user_id; optional " +
            "count (1-35, default 30) and cursor for the next page. For " +
            "one video by id or URL use unlimitedscrapers#tiktok/video; " +
            "for follower counts and bio use " +
            "unlimitedscrapers#tiktok/user/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call " +
            "with neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/posts" },
    input: { schema: { queryParams: zUserPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0004",
            consumes: { credit: "default", amount: 4 },
        },
    },
});
