import { defineEndpoint } from "@shared/core";
import { zZalTrackSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — Search Zalando for products.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZalTrack Search",
        summary: "Search Zalando for products.",
        description:
            "Search a Zalando store for keywords and get the products: article " +
            "reference, title, image, price and currency, rating and review " +
            "count.",
        docsUrl: "https://www.zaltrack.dev/docs",
        categories: ["zalando"],
        notes: [
            "Free; up to 30 searches an hour. On the free plan each call counts toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zZalTrackSearchQueryParams } },
});
