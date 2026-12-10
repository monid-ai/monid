import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramCommentsQueryParams } from "./schema/inputs.ts";

/** GET /v1/instagram/comments: on a post or reel, newest first, with likes. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Comments",
        summary: "Returns the top-level comments on a public Instagram " +
            "post, reel or carousel, newest first, a page at a time, " +
            "from its link or shortcode.",
        description: "Returns the top-level comments on a public Instagram " +
            "post, reel or carousel, newest first, a page at a time, " +
            "from its link or shortcode. Each has its text, posting " +
            "time, like count, whether the post's author wrote it, and " +
            "the commenter's username, ID, picture and verified badge.",
        docsUrl: "https://socialtap.dev/docs/reference/instagram/comments/",
        categories: ["instagram"],
        notes: [
            "Replies aren't listed: Instagram shows them only to signed-in " +
            "visitors.",
            "reply_count, is_pinned, is_liked_by_author and the " +
            "commenter's display name are null: Instagram doesn't show " +
            "them logged out.",
            "A comment's url is its permalink, which Instagram opens only " +
            "for signed-in visitors.",
        ],
    },
    request: { method: "GET", path: "/v1/instagram/comments" },
    input: { schema: { queryParams: zInstagramCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
