import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListOutput, zTikTokUser } from "../../schema/outputs.ts";
import { zSearchUsersQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/search/users (v2: every field TikTok returns) — billed per
 *  completed call, also when it finds nothing; errors are free. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Search",
        summary: "The top TikTok accounts matching a name, with every field " +
            "TikTok returns, usually 1-5.",
        description: "Returns the top TikTok accounts matching a query, " +
            "usually 1-5. Each item is TikTok's full user object, every field TikTok " +
            "returns: id, url, uid, unique_id (handle), nickname, sec_uid, signature " +
            "(bio), follower_count, following_count, total_favorited, aweme_count, " +
            "avatars, verification and the rest; the rest of TikTok's search card is " +
            "under search_card, including the account's recent videos " +
            "(search_card.items). Input: query; fields=clean for a compact shape. " +
            "Name-like queries work best; topic queries can return an empty list. One " +
            "page only. If you already know the handle, use " +
            "unlimitedscrapers#tiktok/profile.",
        docsUrl: "https://unlimitedscrapers.com/docs",
        categories: ["tiktok"],
        notes: [
            "First page only: has_more is always false.",
        ],
    },
    endpoint: "/tiktok/search-users",
    request: { method: "GET", path: "/tiktok/search/users" },
    input: { schema: { queryParams: zSearchUsersQueryParams } },
    /** The vendor's rate for this endpoint; the rest settle the provider's. */
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0005 },
        },
    },
    // Passthrough documentation of the v2 envelope (AGENT.md: typed
    // TikTok fields, every object loose, any record accepted.
    output: { schema: zListOutput(zTikTokUser) },
});
