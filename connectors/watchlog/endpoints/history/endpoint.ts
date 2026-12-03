import { defineEndpoint } from "@shared/core";
import { zWatchlogHistoryQueryParams } from "./schema/inputs.ts";

/**
 * GET /history — Read the price history Watchlog has recorded.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Watchlog Price History",
        summary: "Read the price history Watchlog has recorded.",
        description:
            "Read the price history Watchlog has recorded for a watch reference " +
            "or listing id in a currency: lowest, highest and average price over " +
            "the period, and the dated price points. A reference with filters " +
            "(126610LN:used:europe) has its own history. Empty when nobody tracks " +
            "it yet.",
        docsUrl: "https://www.watchlog.dev/docs",
        categories: ["watches"],
        notes: [
            "Free; up to 600 reads an hour. The free plan reads the last 30 days and counts each call toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/history" },
    input: { schema: { queryParams: zWatchlogHistoryQueryParams } },
});
