import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/posts — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Posts",
        summary: "$0.0005/call: a TikTok creator's public videos, newest " +
            "first, by username or user_id.",
        description:
            "$0.0005 per call. Returns a TikTok creator's public videos, " +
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
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
