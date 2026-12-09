import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUserProfileQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/profile — 2 credits ($0.0002) per call that
 *  returns data; an empty result or an error settles 0. Leaf PER_UNIT so
 *  the provider evidence can count the call 0 when the vendor's
 *  `credits_used` meter reports 0 (a zero claim alone would fall back to
 *  the fold). */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Profile",
        summary: "$0.0002/call: one public TikTok profile with follower, " +
            "following, like and video counts.",
        description: "$0.0002 per call. Returns one public TikTok profile: " +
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
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned data, $0.0002",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
