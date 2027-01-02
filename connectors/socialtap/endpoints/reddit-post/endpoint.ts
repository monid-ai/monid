import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/reddit/post: upvotes, comment count, media and flair. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Post",
        summary: "Returns a public Reddit post from its link, share link " +
            "or ID: title, text, author, subreddit, score, upvote ratio " +
            "and comment count.",
        description: "Returns a public Reddit post from its link, share " +
            "link or ID: title, text, author, subreddit, score, upvote " +
            "ratio and comment count. It has a gallery's images or the " +
            "video with its length, a link post's page, award count and " +
            "flair. Flags mark NSFW, spoiler, locked, archived and " +
            "crosspost posts. Follow up with " +
            "socialtap#v1/reddit/comments for its comments.",
        docsUrl: "https://socialtap.dev/docs/reference/reddit/post/",
        categories: ["reddit"],
        notes: [
            "A banned subreddit's post returns not_found. A private or " +
            "quarantined subreddit's post returns " +
            "private_or_unavailable.",
            "metrics.like_count is the post's score (upvotes minus " +
            "downvotes). Reddit shows a downvoted post's score as 0, so " +
            "a 0 with upvote_ratio below 0.5 is null.",
            "A body Reddit removed or its author deleted is text null, not " +
            "Reddit's [removed] or [deleted] placeholder.",
            "Images, GIFs and videos inside a text post's body are its " +
            "media[], in order, and the post stays type text.",
            "View, share and save counts and is_pinned are null: Reddit's " +
            "post page shows none of them logged out.",
        ],
    },
    request: { method: "GET", path: "/v1/reddit/post" },
    input: { schema: { queryParams: zRedditPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
