import { defineEndpoint } from "@shared/core";
import { zRedditSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /reddit/search/posts — Reddit Post Search. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Post Search",
        summary:
            "Search Reddit posts by keyword, with sort, time window and subreddit filters: title, score, comments and author.",
        description:
            "Search Reddit posts by keyword. Sort by relevance, hot, top, new or comments, limit the time window (hour to all time) and restrict the search to one subreddit. Each post has ID, title, text, author, subreddit, score, comment count, creation time, flair, URL and media links. Suited to market research, voice-of-customer and topic monitoring. Read the discussion with scrappa#reddit/post/comments.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_search_posts",
        categories: ["reddit"],
        notes: [
            "`query` is required. `sort` is relevance, hot, top, new or comments; `t` is hour, day, week, month, year or all. `after` takes the cursor of the previous page unchanged. `nsfw` is true or false.",
            "Posts are written by the public; usernames are public Reddit names. Do not use them to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/reddit/search/posts" },
    input: {
        schema: {
            queryParams: zRedditSearchPostsQueryParams,
        },
    },
});
