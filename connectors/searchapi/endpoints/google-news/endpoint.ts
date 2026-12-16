import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_news`: Google News search. */
export default defineEndpoint({
    meta: {
        displayName: "Google News Results",
        summary:
            "Search Google News and return articles with title, source and " +
            "date.",
        description:
            "Search Google News and get articles with title, source, date, " +
            "snippet and link. `time_period` limits to the last hour, day, " +
            "week, month or year, and `location` sets the edition. For one " +
            "site's coverage put site:example.com in `q`. Use " +
            "`searchapi#google/search` for the general web.",
        docsUrl: "https://www.searchapi.io/docs/google-news",
        categories: ["news-search"],
    },
    endpoint: "/google/news",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `google_news`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "google_news" },
        }),
    },
});
