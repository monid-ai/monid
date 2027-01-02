import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zThreadsProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/threads/profile: exact follower count, bio and bio links. */
export default defineEndpoint({
    meta: {
        displayName: "Threads Profile",
        summary: "Returns a public Threads profile from a username, " +
            "numeric ID or profile link: exact follower count, bio, bio " +
            "links, name and verified badge.",
        description: "Returns a public Threads profile from a username, " +
            "numeric ID or profile link: exact follower count, bio, bio " +
            "links, name and verified badge. It also has the user ID, " +
            "the largest profile picture, whether the account is " +
            "private, the topic labels Threads shows on the profile, and " +
            "which bio links Threads marks verified. Follow up with " +
            "socialtap#v1/threads/posts for the account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/threads/profile/",
        categories: ["threads"],
        notes: [
            "A private account returns its public header with is_private " +
            "true. One Threads hides from logged-out visitors returns " +
            "not_found, as a missing one does.",
            "metrics.following_count, metrics.post_count, " +
            "metrics.total_like_count, metrics.total_view_count, " +
            "created_at, banner_url, category, location and country_code " +
            "are null, and type is unknown, because Threads doesn't show " +
            "them logged out.",
            "When Threads returns only part of a profile, is_private, " +
            "external_links, interest_tags and verified_link_urls are " +
            "left empty, the rest is returned, and a partial_data " +
            "warning says so.",
        ],
    },
    request: { method: "GET", path: "/v1/threads/profile" },
    input: { schema: { queryParams: zThreadsProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
