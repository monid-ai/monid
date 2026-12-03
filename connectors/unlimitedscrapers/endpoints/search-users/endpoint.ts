import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchUsersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/users — 5 credits ($0.0005) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Search",
        summary: "$0.0005/call: the top TikTok accounts matching a name, " +
            "usually 1-5.",
        description:
            "$0.0005 per call. Returns the top TikTok accounts matching a " +
            "query, usually 1-5, each with user_id, username, nickname, " +
            "sec_uid, bio, verified, followers, following, likes, videos, " +
            "avatar and url. Input: query. Name-like queries work best; " +
            "topic queries can return an empty list. One page only. If " +
            "you already know the handle, use " +
            "unlimitedscrapers#tiktok/user/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "First page only: has_more is always false.",
            "An empty result (data: []) costs 0.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/users" },
    input: { schema: { queryParams: zSearchUsersQueryParams } },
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
