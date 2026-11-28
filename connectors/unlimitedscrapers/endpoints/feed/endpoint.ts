import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFeedQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/feed — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok For You Feed",
        summary: "$0.0005/call: the current TikTok For You / trending feed, " +
            "about 7-12 videos.",
        description: "$0.0005 per call. Returns the current TikTok For You / " +
            "trending feed: about 7-12 videos, each with id, caption " +
            "(desc), create_time, stats {views, likes, comments, shares, " +
            "saves}, author {user_id, username, nickname, sec_uid, " +
            "verified, avatar}, music {id, title, author}, hashtags, " +
            "duration_ms, cover, is_pinned, region and url. No input " +
            "needed. One page only (has_more is always false); call again " +
            "for a fresh page. Locality is set by the service, not by the " +
            "caller. For a topic use " +
            "unlimitedscrapers#tiktok/search/videos or " +
            "unlimitedscrapers#tiktok/hashtag/videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
    },
    request: { method: "GET", path: "/tiktok/feed" },
    input: { schema: { queryParams: zFeedQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
