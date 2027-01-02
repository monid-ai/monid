import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/posts: account videos and photo posts, newest first. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Posts",
        summary: "Returns a TikTok account's public videos and photo " +
            "posts, newest first, a page at a time, from a username, " +
            "profile link, user ID or secUid.",
        description: "Returns a TikTok account's public videos and photo " +
            "posts, newest first, a page at a time, from a username, " +
            "profile link, user ID or secUid. Each has its caption, " +
            "hashtags, mentions, publish time, duration, cover, photos " +
            "and view, like, comment and share counts. Follow up with " +
            "socialtap#v1/tiktok/post for one post in full, " +
            "socialtap#v1/tiktok/comments for its comments and " +
            "socialtap#v1/tiktok/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/posts/",
        categories: ["tiktok"],
        notes: [
            "A private account returns private_or_unavailable. An account " +
            "with no posts returns an empty page.",
            "With meta.source page, TikTok withheld its list: the first " +
            "page holds the latest 10 or so posts, with views but no " +
            "likes, comments, shares or duration, and ends at " +
            "platform_limit.",
            "TikTok rounds large view, like, comment and share counts, and " +
            "approximate_fields lists them.",
            "media[].url is null for videos, because TikTok serves their " +
            "files only with a cookie.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/posts" },
    input: { schema: { queryParams: zTiktokPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
