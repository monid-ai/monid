import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zXPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/x/post: full text, media and exact view counts. */
export default defineEndpoint({
    meta: {
        displayName: "X (Twitter) Post",
        summary: "Returns a public X (formerly Twitter) post from its link " +
            "or ID: full text, author, media, and exact view, like, " +
            "repost, reply, quote and bookmark counts.",
        description: "Returns a public X (formerly Twitter) post from its " +
            "link or ID: full text, author, media, and exact view, like, " +
            "repost, reply, quote and bookmark counts. Long posts and X " +
            "Articles come whole. It also has the post it quotes or " +
            "replies to, its poll with exact votes, link card, hashtags, " +
            "mentions, cashtags, community and edit history.",
        docsUrl: "https://socialtap.dev/docs/reference/x/post/",
        categories: ["twitter"],
        notes: [
            "metrics.comment_count counts replies and save_count " +
            "bookmarks. share_count is always null, and view_count is " +
            "null on posts older than X's view counts.",
            "text is the whole post, with X's t.co links written out and " +
            "without the trailing link to its own media or quoted post.",
            "A repost keeps its own id, author and published_at, but its " +
            "text, media and metrics are the reposted post's: X counts " +
            "nothing on a repost itself.",
            "platform_type is post, reply, quote, repost or article. On an " +
            "article, title and text are the article's.",
            "With meta.source page, conversation_id, source and a quoted " +
            "post's save_count are null. When metrics.save_count is " +
            "null, so are repost, quote and view counts, and long text " +
            "is cut (approximate_fields).",
            "Deleted posts and posts from suspended accounts return " +
            "not_found. Posts from protected accounts and age-restricted " +
            "posts return private_or_unavailable.",
        ],
    },
    request: { method: "GET", path: "/v1/x/post" },
    input: { schema: { queryParams: zXPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
