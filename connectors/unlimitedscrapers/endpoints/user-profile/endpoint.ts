import { defineEndpoint } from "@shared/core";
import { zObjectOutput, zTikTokProfile } from "../../schema/outputs.ts";
import { zUserProfileQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/profile (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Profile",
        summary: "One public TikTok profile with every field TikTok returns: " +
            "counts, bio, avatar, verification.",
        description: "Returns one public TikTok profile: TikTok's whole " +
            "profile answer (common {user_profile_info, user_statics_info, " +
            "user_account_info}, header with the follower, following and like counts, " +
            "nav_bar with the bio, profile_tab), every field, plus id (the user id) " +
            "and url. fields=clean returns a compact {user_id, username, nickname, " +
            "sec_uid, bio, avatar, private, stats {followers, following, likes, " +
            "videos}, url} instead. Input: username (handle without @) or numeric " +
            "user_id; optional sec_user_id. Use it to read an account's counts, or " +
            "to turn a handle into its user_id and sec_uid. For the account's " +
            "videos use unlimitedscrapers#tiktok/profile-videos.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
        ],
    },
    endpoint: "/tiktok/profile",
    request: { method: "GET", path: "/tiktok/user/profile" },
    input: { schema: { queryParams: zUserProfileQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zObjectOutput(zTikTokProfile) },
});
