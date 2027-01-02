import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/reddit/search_posts: posts by keyword, with Reddit's search operators. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Search",
        summary: "Searches public Reddit posts by keyword, across Reddit " +
            "or in one subreddit, by best match, newest, top or most " +
            "comments.",
        description: "Searches public Reddit posts by keyword, across " +
            "Reddit or in one subreddit, by best match, newest, top or " +
            "most comments. Each has its link, title, time, exact score " +
            "and comment count, author, subreddit, spoiler mark and " +
            "preview image. Filter by uploaded image, video or gallery, " +
            "and add each post's text with include_body. Follow up with " +
            "socialtap#v1/reddit/post for one post in full and " +
            "socialtap#v1/reddit/comments for its comments.",
        docsUrl: "https://socialtap.dev/docs/reference/reddit/search-posts/",
        categories: ["reddit"],
        notes: [
            "Logged out, Reddit's search leaves out NSFW posts and posts " +
            "of quarantined subreddits.",
            "Scores are exact, but Reddit shows a score at or below zero " +
            "as 0, so metrics.like_count is null for a 0.",
            "With media=image or video, type is exact. With carousel, a " +
            "result that shows no gallery has type in approximate_fields " +
            "and media in unknown_fields.",
            "With media on popular or most_comments, most results show " +
            "only a thumbnail: media[].url is null, and with any, type " +
            "is image in approximate_fields.",
            "socialtap#v1/reddit/post returns what search leaves out: a " +
            "video's media[].url, always null here, and the text of a " +
            "post include_body couldn't read.",
            "media is not taken with site:, url: or self:yes in query: " +
            "that returns invalid_input.",
        ],
    },
    request: { method: "GET", path: "/v1/reddit/search_posts" },
    input: { schema: { queryParams: zRedditSearchPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});
