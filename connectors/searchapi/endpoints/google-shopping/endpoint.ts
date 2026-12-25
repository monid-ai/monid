import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=google_shopping`: Google Shopping search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Shopping Products",
        summary:
            "Search Google Shopping and return products with price, seller and " +
            "rating.",
        description:
            "Search Google Shopping and get products with title, price, seller, " +
            "rating, reviews and delivery. Filter by price range and sort by " +
            "price or rating; set `location`/`gl` for a local market. Use " +
            "`searchapi#amazon/search` for Amazon listings.",
        docsUrl: "https://www.searchapi.io/docs/google-shopping",
        categories: ["google-shopping"],
        notes: [
            "`location` and `uule` cannot be used together. When `shoprs` " +
            "is set it takes priority over `sort_by`, `price_min` and " +
            "`price_max`.",
        ],
    },
    endpoint: "/google/shopping",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "google_shopping",
            },
        }),
    },
});
