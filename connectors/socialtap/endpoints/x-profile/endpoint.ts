import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zXProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/x/profile: exact follower counts, bio and verification. */
export default defineEndpoint({
    meta: {
        displayName: "X (Twitter) Profile",
        summary: "Returns a public X (formerly Twitter) profile from a " +
            "username, link or ID: exact follower, following and post " +
            "counts, bio, links and verification.",
        description: "Returns a public X (formerly Twitter) profile from a " +
            "username, link or ID: exact follower, following and post " +
            "counts, bio, links and verification. It also has the " +
            "website, location, join date, full-size picture and header, " +
            "check type, affiliate badge and professional category. " +
            "Whether posts are protected, pinned posts and X's media, " +
            "like and list counts come too. Follow up with " +
            "socialtap#v1/x/posts for the account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/x/profile/",
        categories: ["twitter"],
        notes: [
            "A protected account returns its profile, with is_private true " +
            "and the name, bio, links and counts X shows logged out.",
            "type is organization for accounts X verifies as a business or " +
            "government, and unknown otherwise: X doesn't label people.",
            "metrics.total_like_count, total_view_count and country_code " +
            "are always null: X doesn't show them logged out.",
            "bio has X's t.co links written out, and external_links lists " +
            "the website first, then each link in the bio.",
            "When meta.source is page, the media, like and list counts, " +
            "identity verification, withheld countries and a protected " +
            "account's pinned posts are null or in unknown_fields.",
            "Unknown and suspended accounts return not_found. Accounts X " +
            "withholds for another reason return private_or_unavailable.",
        ],
    },
    request: { method: "GET", path: "/v1/x/profile" },
    input: { schema: { queryParams: zXProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
