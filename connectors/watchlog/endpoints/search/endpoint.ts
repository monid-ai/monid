import { defineEndpoint } from "@shared/core";
import { zWatchlogSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — Search the watch market for products.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Watchlog Search",
        summary: "Search the watch market for products.",
        description:
            "Search the watch market: models matching the keywords first " +
            "(watch_id is their reference number, price the lowest asking price " +
            "across the market), then current listings (watch_id is the listing " +
            "id).",
        docsUrl: "https://www.watchlog.dev/docs",
        categories: ["watches"],
        notes: [
            "Free; up to 30 searches an hour. On the free plan each call counts toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zWatchlogSearchQueryParams } },
});
