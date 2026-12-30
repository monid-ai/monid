import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokUser } from "../../schema/outputs.ts";
import { zUserFollowersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/followers (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Followers",
        summary: "The public followers of a TikTok account with every field " +
            "TikTok returns, up to 50 per page.",
        description: "Returns the public followers of a TikTok account, up " +
            "to 50 per page. Each item is TikTok's full user object, every field " +
            "TikTok returns: id, url, uid, unique_id (handle), nickname, sec_uid, " +
            "signature (bio), follower_count, following_count, total_favorited, " +
            "aweme_count, avatars, verification and the rest. TikTok's total follower " +
            "count is in meta.tiktok.total. Input: username (handle without @) or " +
            "numeric user_id; optional sec_user_id, count (1-50, default 30), cursor " +
            "for the next page, fields=clean for a compact shape. For the account's " +
            "own counts use unlimitedscrapers#tiktok/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "Send username or user_id; one of them is required (a call with neither " +
            "returns 400, uncharged).",
            "A hidden followers list (followers_hidden) and a private, suspended or " +
            "missing account (account_private, account_suspended, " +
            "account_deactivated) are billed calls with no data.",
        ],
    },
    endpoint: "/tiktok/followers",
    request: { method: "GET", path: "/tiktok/user/followers" },
    input: { schema: { queryParams: zUserFollowersQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokUser) },
});
