import { defineEndpoint } from "@shared/core";
import { zWaltrackHistoryQueryParams } from "./schema/inputs.ts";

/**
 * GET /history — Read the price history Waltrack has recorded.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Waltrack Price History",
        summary: "Read the price history Waltrack has recorded.",
        description:
            "Read the price history Waltrack has recorded for a Walmart item ID: " +
            "lowest, highest and average price over the period, and the dated " +
            "price points with stock and seller. Empty when nobody tracks the " +
            "item yet.",
        docsUrl: "https://www.waltrack.dev/docs",
        categories: ["walmart"],
        notes: [
            "Free; up to 600 reads an hour. The free plan reads the last 30 days and counts each call toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/history" },
    input: { schema: { queryParams: zWaltrackHistoryQueryParams } },
});
