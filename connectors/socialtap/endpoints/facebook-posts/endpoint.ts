import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/facebook/posts: newest first, with exact reactions and shares. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Profile Posts",
        summary: "Returns a public Facebook Page's or person's posts, " +
            "newest first, a page at a time.",
        description: "Returns a public Facebook Page's or person's posts, " +
            "newest first, a page at a time. Each has its text with " +
            "hashtags and mentions, its media, link card or shared post, " +
            "publish time, and exact reaction, comment and share counts " +
            "with reactions by type. A video adds its views, and the " +
            "author comes with name, picture and badge. Follow up with " +
            "socialtap#v1/facebook/post for one post in full.",
        docsUrl: "https://socialtap.dev/docs/reference/facebook/posts/",
        categories: ["facebook"],
        notes: [
            "The pinned post isn't listed first: it appears at its publish " +
            "date.",
            "A profile Facebook shows nothing of logged out (not public, " +
            "deactivated, age-restricted or an unknown name) returns " +
            "private_or_unavailable: Facebook answers them alike.",
            "Comments are counted, not listed.",
        ],
    },
    request: { method: "GET", path: "/v1/facebook/posts" },
    input: { schema: { queryParams: zFacebookPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
