import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSearchUsersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/users — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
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
            "An empty result (data: []) is a successful call and is " +
            "billed.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/users" },
    input: { schema: { queryParams: zSearchUsersQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
