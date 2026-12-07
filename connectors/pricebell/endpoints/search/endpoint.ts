import { defineEndpoint } from "@shared/core";
import { zPricebellSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — Search Google Shopping for products.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "PriceBell Google Shopping Search",
        summary: "Search Google Shopping for products.",
        description:
            "Search Google Shopping in one of 33 countries for keywords and " +
            "get the products, sponsored ones included: Google product ID, " +
            "title, image, price and currency, rating and review count.",
        docsUrl: "https://www.pricebell.dev/docs",
        categories: ["google-shopping"],
        notes: [
            "Free; up to 30 searches an hour. On the free plan each call counts toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zPricebellSearchQueryParams } },
});
