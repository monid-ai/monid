import { defineEndpoint } from "@shared/core";
import { zRedditUserPostsQueryParams } from "./schema/inputs.ts";

/** GET /reddit/user/posts — Reddit User Posts. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit User Posts",
        summary:
            "List the posts a Reddit user made: title, subreddit, score and comment count, with sort and paging.",
        description:
            "List the posts one Reddit user submitted, with the full post shape: ID, title, text, subreddit, score, comment count, creation time and URL, sorted hot, new, top or controversial with an optional time window. Paged with an `after` cursor. Suited to following a public account such as a company, a founder or an AMA host. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_user_posts",
        categories: ["reddit"],
        notes: [
            "`username` is required. `t` is accepted only with `sort` top or controversial; with another sort, or none, the vendor answers 422. `after` takes the cursor of the previous page unchanged.",
        ],
    },
    request: { method: "GET", path: "/reddit/user/posts" },
    input: {
        schema: {
            queryParams: zRedditUserPostsQueryParams,
        },
    },
});
