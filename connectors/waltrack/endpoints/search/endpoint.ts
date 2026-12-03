import { defineEndpoint } from "@shared/core";
import { zWaltrackSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — Search Walmart for products.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Waltrack Search",
        summary: "Search Walmart for products.",
        description:
            "Search walmart.com for keywords and get the products: item ID, " +
            "title, image, price and currency, rating and review count.",
        docsUrl: "https://www.waltrack.dev/docs",
        categories: ["walmart"],
        notes: [
            "Free; up to 30 searches an hour. On the free plan each call counts toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zWaltrackSearchQueryParams } },
});
