import { defineEndpoint } from "@shared/core";
import { zPricebellHistoryQueryParams } from "./schema/inputs.ts";

/**
 * GET /history — Read the price history PriceBell has recorded.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "PriceBell Price History",
        summary: "Read the price history PriceBell has recorded.",
        description:
            "Read the price history PriceBell has recorded for a Google " +
            "Shopping product ID in one country: lowest, highest and average " +
            "price over the period, and the dated price points with stock and " +
            "seller. Empty when nobody tracks the product there yet.",
        docsUrl: "https://www.pricebell.dev/docs",
        categories: ["google-shopping"],
        notes: [
            "Free; up to 600 reads an hour. The free plan reads the last 30 days and counts each call toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/history" },
    input: { schema: { queryParams: zPricebellHistoryQueryParams } },
});
