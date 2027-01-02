import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGsRedditRedditSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/reddit/search/posts (reddit.search.posts): 2 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Post Search",
        summary: "Search posts across Reddit or in one subreddit.",
        description:
            "Search public Reddit posts across all of Reddit or inside one " +
            "subreddit, sorted by relevance, new, top, comments or hot, with an " +
            "optional time window and score, comment-count and post-type filters. " +
            "Returns Reddit's own Listing of t3 Things (title, selftext, author, " +
            "score, num_comments, permalink, created_utc) and an `after` cursor " +
            "for the next page. For a known subreddit's feed use " +
            "groundsocial#reddit/subreddits/{name}/posts; for a post's comment " +
            "tree use groundsocial#reddit/posts/{id}.",
        docsUrl: "https://groundsocial.dev/reddit-api",
        categories: ["reddit"],
    },
    request: { method: "GET", path: "/reddit/search/posts" },
    input: {
        schema: {
            queryParams: zGsRedditRedditSearchPostsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
