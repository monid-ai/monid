import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zThreadsPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/threads/posts: pinned first, with exact likes, replies and reposts. */
export default defineEndpoint({
    meta: {
        displayName: "Threads Posts",
        summary: "Returns a public Threads account's posts, pinned first " +
            "and then newest first, from its username, numeric ID or " +
            "profile link.",
        description: "Returns a public Threads account's posts, pinned " +
            "first and then newest first, from its username, numeric ID " +
            "or profile link. Each post has its text, publish time, " +
            "images, videos with their length, carousels, link cards, " +
            "quoted posts, topic tags, mentions, and exact like, reply, " +
            "repost, quote and share counts. Page back through the " +
            "account's whole history.",
        docsUrl: "https://socialtap.dev/docs/reference/threads/posts/",
        categories: ["threads"],
        notes: [
            "Each item is the first post of a thread, and the author's " +
            "follow-up posts in it are not separate items. Replies to " +
            "other accounts and reposts are not included.",
            "metrics.view_count and metrics.save_count are null because " +
            "Threads doesn't show them logged out. metrics.like_count is " +
            "null when the author hides it.",
        ],
    },
    request: { method: "GET", path: "/v1/threads/posts" },
    input: { schema: { queryParams: zThreadsPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
