import { defineEndpoint } from "@shared/core";
import { zListOutput, zTikTokUser } from "../../schema/outputs.ts";
import { zSearchUsersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/users (v2: every field TikTok returns) — the provider's flat
 *  $0.0005 per successful call, empty results included; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Search",
        summary:
            "$0.0005/call: the top TikTok accounts matching a name, with every field " +
            "TikTok returns, usually 1-5.",
        description:
            "$0.0005 per call. Returns the top TikTok accounts matching a query, " +
            "usually 1-5. Each item is TikTok's full user object, every field TikTok " +
            "returns: id, url, uid, unique_id (handle), nickname, sec_uid, signature " +
            "(bio), follower_count, following_count, total_favorited, aweme_count, " +
            "avatars, verification and the rest; the rest of TikTok's search card is " +
            "under search_card, including the account's recent videos " +
            "(search_card.items). Input: query; fields=clean for a compact shape. " +
            "Name-like queries work best; topic queries can return an empty list. One " +
            "page only. If you already know the handle, use " +
            "unlimitedscrapers#tiktok/user/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "First page only: has_more is always false.",
        ],
    },
    request: { method: "GET", path: "/tiktok/search/users" },
    input: { schema: { queryParams: zSearchUsersQueryParams } },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokUser) },
});
