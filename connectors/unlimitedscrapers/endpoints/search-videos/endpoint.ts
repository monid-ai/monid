import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/videos — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Video Search",
        summary: "$0.0005/call: keyword search over TikTok videos, about 10 " +
            "per page, with sort and date filters.",
        description:
            "$0.0005 per call. Keyword search over TikTok videos (the " +
            "Videos tab), about 10 per page, each with id, caption " +
            "(desc), create_time, stats {views, likes, comments, shares, " +
            "saves}, author {user_id, username, nickname, sec_uid, " +
            "verified, avatar}, music {id, title, author}, hashtags, " +
            "duration_ms, cover, is_pinned, region and url. Input: query " +
            "(up to 200 characters); optional sort_by (relevance, " +
            "most-liked, date-posted), date_posted (all-time, yesterday, " +
            "this-week, this-month, last-3-months, last-6-months) and " +
            "cursor for the next page. For accounts use " +
            "unlimitedscrapers#tiktok/search/users; for hashtags " +
            "unlimitedscrapers#tiktok/hashtag/search.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "The cursor carries the search session but not sort_by or " +
            "date_posted: send the same values on every page.",
            "Each page is sorted on its own, so neighboring pages can " +
            "overlap a little; de-duplicate by id.",
            "Page through gently: rapid bursts of next-page calls can hit " +
            "TikTok's rate wall, which shows up as a retryable 503.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/videos" },
    input: { schema: { queryParams: zSearchVideosQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
