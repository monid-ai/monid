import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/instagram/profile: exact follower counts, bio and bio links. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Profile",
        summary: "Returns a public Instagram profile from a username, " +
            "profile link or user ID, with its exact follower, following " +
            "and post counts.",
        description: "Returns a public Instagram profile from a username, " +
            "profile link or user ID, with its exact follower, following " +
            "and post counts. You also get the bio and its links, name, " +
            "verified badge, largest profile picture, category, account " +
            "type, privacy, Meta-wide ID and whether a story is up. " +
            "Follow up with socialtap#v1/instagram/posts for the " +
            "account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/instagram/profile/",
        categories: ["instagram"],
        notes: [
            "A private account returns its profile with is_private true " +
            "and the counts Instagram shows. Age-restricted accounts " +
            "return private_or_unavailable. Unknown, deactivated and " +
            "banned ones return not_found.",
            "location, country_code, created_at, banner_url, " +
            "metrics.total_like_count and metrics.total_view_count are " +
            "null: Instagram doesn't show them logged out. Business " +
            "email, phone and address aren't returned.",
            "type is always unknown: Instagram's account type " +
            "(platform_specific.instagram.account_type) says nothing of " +
            "who runs the account.",
            "With meta.source page, category and account_type are null and " +
            "avatar_url is 150 pixels, not full size. A partial_data " +
            "warning that names category means the same.",
            "When unknown_fields lists external_links, bio, " +
            "metrics.following_count, category and account_type are null " +
            "too, and avatar_url is 100 pixels.",
            "metrics.post_count is exact, except on a rare answer where " +
            "Instagram showed only a rounded count, which " +
            "approximate_fields lists.",
        ],
    },
    request: { method: "GET", path: "/v1/instagram/profile" },
    input: { schema: { queryParams: zInstagramProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
