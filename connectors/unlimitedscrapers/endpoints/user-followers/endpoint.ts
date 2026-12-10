import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserFollowersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/followers — 5 credits ($0.0005) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Followers",
        summary: "$0.0005/call: the public followers of a TikTok account, up " +
            "to 50 per page, by username or user_id.",
        description:
            "$0.0005 per call. Returns the public followers of a TikTok " +
            "account, up to 50 accounts per page. Each account has " +
            "user_id, username, nickname, sec_uid, bio, verified, " +
            "followers, following, likes, videos, avatar and url. Input: " +
            "username (handle without @) or numeric user_id; optional " +
            "sec_user_id, count (1-50, default 30) and cursor for the " +
            "next page. For the account's own counts use " +
            "unlimitedscrapers#tiktok/user/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call " +
            "with neither returns 400, uncharged).",
            "An empty page (data: []) costs 0.",
            "If the user hides their followers list the call returns " +
            "403 followers_hidden (retryable false), uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/followers" },
    input: { schema: { queryParams: zUserFollowersQueryParams } },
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
