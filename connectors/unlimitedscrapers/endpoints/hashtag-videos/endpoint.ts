import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zHashtagVideosQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/hashtag/videos — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Hashtag Videos",
        summary: "$0.0005/call: TikTok videos under a hashtag, up to 50 per " +
            "page.",
        description:
            "$0.0005 per call. Returns TikTok videos under a hashtag, up " +
            "to 50 per page, each with id, caption (desc), create_time, " +
            "stats {views, likes, comments, shares, saves}, author " +
            "{user_id, username, nickname, sec_uid, verified, avatar}, " +
            "music {id, title, author}, hashtags, duration_ms, cover, " +
            "is_pinned, region and url. Input: hashtag name (without #) " +
            "or numeric ch_id; optional count (1-50, default 30) and " +
            "cursor for the next page. For the hashtag's view and use " +
            "counts use unlimitedscrapers#tiktok/hashtag.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send hashtag or ch_id; one of them is required (a call with " +
            "neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/hashtag/videos" },
    input: { schema: { queryParams: zHashtagVideosQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
