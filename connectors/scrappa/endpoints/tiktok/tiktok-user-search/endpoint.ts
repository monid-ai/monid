import { defineEndpoint } from "@shared/core";
import { zTiktokUserSearchQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/search — TikTok User Search. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Search",
        summary:
            "Search TikTok accounts by name, niche or brand: username, nickname, follower count and verified flag.",
        description:
            "Search public TikTok accounts by a keyword such as a username fragment, brand name or creator niche: user ID, username, nickname, avatar, bio, verified flag and follower count for up to 50 matches per page, with a cursor for the next page. Suited to finding creators and brand accounts. Get a full profile with scrappa#tiktok/user/profile.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_user_search",
        categories: ["tiktok", "people-enrichment"],
        notes: [
            "`keywords` is required; `count` is up to 50. Pass the same `keywords` with the returned cursor to page; the cursor is a number and `cursor` takes it as it is. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/search" },
    input: {
        schema: {
            queryParams: zTiktokUserSearchQueryParams,
        },
    },
});
