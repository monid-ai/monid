import { defineEndpoint } from "@shared/core";
import { zRedditSubredditPostsQueryParams } from "./schema/inputs.ts";

/** GET /reddit/subreddit/posts — Reddit Subreddit Posts. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Subreddit Posts",
        summary:
            "List the posts of a subreddit sorted by hot, new, top, rising or controversial, with score and comment counts.",
        description:
            "List the posts of one subreddit, sorted hot (default), new, top, rising or controversial with an optional time window: ID, title, text, author, score, comment count, creation time, flair, URL and media. Paged with an `after` cursor. Suited to community monitoring, trend and launch tracking. Read a thread with scrappa#reddit/post/comments.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_subreddit_posts",
        categories: ["reddit"],
        notes: [
            "`subreddit` is required, without the r/. `t` is accepted only with `sort` top or controversial; with another sort, or none, the vendor answers 422. `after` takes the cursor of the previous page unchanged.",
        ],
    },
    request: { method: "GET", path: "/reddit/subreddit/posts" },
    input: {
        schema: {
            queryParams: zRedditSubredditPostsQueryParams,
        },
    },
});
