import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zUserProfileQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/profile — 1 UnlimitedScrapers credit per successful call
 *  (leaf PER_CALL; the provider's consolidate claims `credits_used`). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Profile",
        summary: "$0.0005/call: one public TikTok profile with follower, " +
            "following, like and video counts.",
        description: "$0.0005 per call. Returns one public TikTok profile: " +
            "user_id, username, nickname, sec_uid, bio, avatar, private " +
            "flag, stats {followers, following, likes, videos} and url. " +
            "Input: username (handle without @) or numeric user_id. Use " +
            "it to read an account's follower and like counts, or to turn " +
            "a handle into its user_id and sec_uid. For the account's " +
            "videos use unlimitedscrapers#tiktok/user/posts.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call " +
            "with neither returns 400, uncharged).",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/profile" },
    input: { schema: { queryParams: zUserProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "calls",
            description: "one successful call, $0.0005",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
