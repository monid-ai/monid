import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsRedditRedditSubredditPostsPathParams,
    zGsRedditRedditSubredditPostsQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/reddit/subreddits/{name}/posts (reddit.subreddit.posts): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Subreddit Posts",
        summary:
            "Posts in a subreddit, by hot, new, top, rising or controversial.",
        description:
            "List posts in one subreddit by hot, new, top, rising, controversial " +
            "or best, with a time window for top and controversial and up to 100 " +
            "posts per page. Returns Reddit's own Listing JSON with an `after` " +
            'cursor. "all" and "popular" work as subreddit names. Use ' +
            "groundsocial#reddit/search/posts to search by keyword instead.",
        docsUrl: "https://groundsocial.dev/reddit-api",
        categories: ["reddit"],
    },
    request: { method: "GET", path: "/reddit/subreddits/{name}/posts" },
    input: {
        schema: {
            pathParams: zGsRedditRedditSubredditPostsPathParams,
            queryParams: zGsRedditRedditSubredditPostsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
