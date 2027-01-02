import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditCommentsQueryParams } from "./schema/inputs.ts";

/** GET /v1/reddit/comments: post comments and replies, in thread order. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Comments",
        summary: "Returns the comments on a public Reddit post, each " +
            "followed by its replies, a page at a time, from the post's " +
            "link or ID.",
        description: "Returns the comments on a public Reddit post, each " +
            "followed by its replies, a page at a time, from the post's " +
            "link or ID. Each has its text, author, posting and edit " +
            "time, score, depth, parent and award count. Flags mark " +
            "comments by the post's author and pinned, moderator, " +
            "collapsed and deleted ones.",
        docsUrl: "https://socialtap.dev/docs/reference/reddit/comments/",
        categories: ["reddit"],
        notes: [
            "A missing post, a banned subreddit's post and a permalink to " +
            "a comment not in the post return not_found. A private or " +
            "quarantined subreddit's post returns " +
            "private_or_unavailable.",
            "metrics.like_count is the comment's score (upvotes minus " +
            "downvotes), null when negative. " +
            "platform_specific.reddit.score has it either way.",
            "metrics.reply_count is null when Reddit holds some replies " +
            'behind a "more replies" link. ' +
            "platform_specific.reddit.more_replies_count then counts " +
            "them, nested replies included.",
            "On a thread with hundreds of top-level comments, a walk drops " +
            "the deepest held-back replies (an items_omitted warning; " +
            "their comment's url lists them), then ends with " +
            "platform_limit.",
            "On a busy thread, a comment posted during your walk can " +
            "appear on a later page out of order, never twice.",
        ],
    },
    request: { method: "GET", path: "/v1/reddit/comments" },
    input: { schema: { queryParams: zRedditCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
