import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/instagram/posts: posts, reels and carousels from a profile. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Posts",
        summary: "Returns a public Instagram account's posts, reels and " +
            "carousels, newest first, a page at a time, from a username, " +
            "profile link or user ID.",
        description: "Returns a public Instagram account's posts, reels " +
            "and carousels, newest first, a page at a time, from a " +
            "username, profile link or user ID. Each has its caption, " +
            "hashtags, mentions, publish time, collaborators, tagged " +
            "accounts, media, and like, comment and view counts, with " +
            "pinned posts marked. Follow up with " +
            "socialtap#v1/instagram/post for one post in full, " +
            "socialtap#v1/instagram/comments for its comments and " +
            "socialtap#v1/instagram/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/instagram/posts/",
        categories: ["instagram"],
        notes: [
            "Pinned posts lead the first page whatever their age. " +
            "Instagram doesn't mark pins logged out, so is_pinned is " +
            "inferred from the order, and null where the order can't " +
            "tell.",
            "view_count covers videos only. like_count and view_count are " +
            "null when the owner hides them.",
            "A later page whose view counts can't be read comes without " +
            "them, with a partial_data warning.",
            "Share and save counts and the caption's language are null: " +
            "Instagram doesn't show them logged out.",
        ],
    },
    request: { method: "GET", path: "/v1/instagram/posts" },
    input: { schema: { queryParams: zInstagramPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
