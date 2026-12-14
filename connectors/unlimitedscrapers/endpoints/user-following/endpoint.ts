import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokUser } from "../../schema/outputs.ts";
import { zUserFollowingQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/following (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Following",
        summary:
            "$0.0005/call: the accounts a TikTok profile follows, with every field " +
            "TikTok returns, up to 50 per page.",
        description:
            "$0.0005 per call. Returns the accounts a TikTok profile follows, up to " +
            "50 per page. Each item is TikTok's full user object, every field TikTok " +
            "returns: id, url, uid, unique_id (handle), nickname, sec_uid, signature " +
            "(bio), follower_count, following_count, total_favorited, aweme_count, " +
            "avatars, verification and the rest. Input: username (handle without @) " +
            "or numeric user_id; optional sec_user_id, count (1-50, default 30), " +
            "cursor for the next page, fields=clean for a compact shape. For the " +
            "account's own counts use unlimitedscrapers#tiktok/user/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "If the user hides their following list the call returns 403 " +
            "following_hidden (retryable false), uncharged; a private or suspended " +
            "account returns 404 not_found, uncharged.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/following" },
    input: { schema: { queryParams: zUserFollowingQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokUser) },
});
