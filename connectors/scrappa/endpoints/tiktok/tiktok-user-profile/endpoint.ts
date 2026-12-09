import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zTiktokUserProfileQueryParams } from "./schema/inputs.ts";

/** GET /tiktok/user/profile — TikTok User Profile. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok User Profile",
        summary:
            "Get a public TikTok profile: nickname, bio, verified flag, region and follower, like and video counts.",
        description:
            "Get the public profile of a TikTok account by username or numeric user ID: nickname, bio (signature), avatar, verified and organisation flags, region, language, linked Instagram, YouTube and X handles where the creator shows them, and the stats (followers, following, total likes, videos, friends). Suited to creator vetting, brand monitoring and influencer research. Find a username with scrappa#tiktok/user/search, and the account's videos with scrappa#tiktok/user/posts.",
        docsUrl: "https://scrappa.co/docs/tiktok/tiktok_user_profile",
        categories: ["tiktok", "people-enrichment"],
        notes: [
            "Send either `unique_id` (the @username, with or without the @) or `user_id` (digits). Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
            "Stats are TikTok's own counters at query time, so they move between calls.",
        ],
    },
    request: { method: "GET", path: "/tiktok/user/profile" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokUserProfileQueryParams.required({ unique_id: true }),
                zTiktokUserProfileQueryParams.required({ user_id: true }),
            ]).describe("Provide at least one of unique_id or user_id."),
        },
    },
});
