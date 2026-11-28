import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zUserFollowingQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/following — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Following",
        summary: "$0.0005/call: the accounts a TikTok profile follows, up to " +
            "50 per page, by username or user_id.",
        description:
            "$0.0005 per call. Returns the accounts a TikTok profile " +
            "follows, up to 50 accounts per page. Each account has " +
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
            "An empty page (data: []) is a real answer and is billed as a " +
            "successful call.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/following" },
    input: { schema: { queryParams: zUserFollowingQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
