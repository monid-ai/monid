import { defineEndpoint } from "@shared/core";
import { zRedditSearchSubredditsQueryParams } from "./schema/inputs.ts";

/** GET /reddit/search/subreddits — Reddit Subreddit Search. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Subreddit Search",
        summary:
            "Search Reddit communities by keyword: name, title, description, subscribers and type.",
        description:
            "Search Reddit communities by keyword: subreddit ID, name, title, public description, subscriber count, creation date, language, over-18 flag and icon. Suited to finding the communities that discuss a topic or product. Read one community with scrappa#reddit/subreddit.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_search_subreddits",
        categories: ["reddit"],
        notes: [
            "`query` is required. The response can be large (dozens of communities), so the fixture of this endpoint is trimmed.",
        ],
    },
    request: { method: "GET", path: "/reddit/search/subreddits" },
    input: {
        schema: {
            queryParams: zRedditSearchSubredditsQueryParams,
        },
    },
});
