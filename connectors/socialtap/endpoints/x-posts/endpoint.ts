import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zXPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/x/posts: latest or most liked posts with exact counts. */
export default defineEndpoint({
    meta: {
        displayName: "X (Twitter) User Posts",
        summary: "Returns a public X (formerly Twitter) account's posts " +
            "from its username, user ID or profile link, latest first or " +
            "its most liked.",
        description: "Returns a public X (formerly Twitter) account's " +
            "posts from its username, user ID or profile link, latest " +
            "first or its most liked. Each has its link, publish time, " +
            "full text with links written out, hashtags, mentions, media " +
            "with every rendition, polls, quoted and reposted posts and " +
            "the pin. Counts of views, likes, replies, reposts, quotes " +
            "and bookmarks are exact. Follow up with socialtap#v1/x/post " +
            "for one post in full.",
        docsUrl: "https://socialtap.dev/docs/reference/x/posts/",
        categories: ["twitter"],
        notes: [
            "Logged out, X lists each account one way: many organizations' " +
            "timeline, newest first and paged far back, or for most " +
            "others about a hundred most liked posts in one page.",
            "For an account X shows by its most liked posts, sort=newest " +
            "returns its latest few own posts, without reposts, ending " +
            "with platform_limit.",
            "For an account X shows by its timeline, sort=popular returns " +
            "that timeline newest first.",
            "Replies to other accounts aren't listed: X shows them only to " +
            "signed-in people. The account's own threads are, each post " +
            "on its own.",
            "A repost's text, media and counts are the reposted post's, " +
            "while its id, url, author and published_at are the " +
            "repost's. platform_specific.x.reposted_post says whose post " +
            "it is.",
            "A protected account returns private_or_unavailable, and a " +
            "suspended one not_found.",
        ],
    },
    request: { method: "GET", path: "/v1/x/posts" },
    input: { schema: { queryParams: zXPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
