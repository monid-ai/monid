import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=amazon_search`: Amazon search. */
export default defineEndpoint({
    meta: {
        displayName: "Amazon Product Search",
        summary:
            "Search Amazon and return products with ASIN, price and rating.",
        description:
            "Search Amazon and get products with ASIN, title, price, rating, " +
            "review count, Prime and sponsored flags. Pick the marketplace with " +
            "`amazon_domain`; sort and page the results. Use " +
            "`searchapi#google/shopping` to compare prices across stores.",
        docsUrl: "https://www.searchapi.io/docs/amazon-search",
        categories: ["amazon"],
        notes: [
            "Pass at least one of `q` or `seller_id`; a request with " +
            "neither is rejected before the wire.",
        ],
    },
    endpoint: "/amazon/search",
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            // the selector alternatives compile to anyOf (D4)
            queryParams: z.union([
                zQuery.required({ q: true }),
                zQuery.required({ seller_id: true }),
            ]),
        },
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: { ...data.input.queryParams, engine: "amazon_search" },
        }),
    },
});
