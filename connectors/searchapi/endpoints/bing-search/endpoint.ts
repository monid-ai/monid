import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=bing`: Bing search. */
export default defineEndpoint({
    meta: {
        displayName: "Bing Search Results",
        summary:
            "Search Bing and return the organic results, ads and related " +
            "searches.",
        description:
            "Live Bing results for one query: organic results, ads, answer box, " +
            "related questions and related searches. Set `location` and `market_code` " +
            "for a local market. Use `searchapi#google/search` for Google.",
        docsUrl: "https://www.searchapi.io/docs/bing",
        categories: ["web-search"],
        notes: [
            "`filters` cannot be combined with `time_period`, " +
            "`time_period_min` or `time_period_max`.",
        ],
    },
    endpoint: "/bing/search",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "bing" },
        }),
    },
});
