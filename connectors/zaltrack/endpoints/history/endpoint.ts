import { defineEndpoint } from "@shared/core";
import { zZalTrackHistoryQueryParams } from "./schema/inputs.ts";

/**
 * GET /history — Read the price history ZalTrack has recorded.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZalTrack Price History",
        summary: "Read the price history ZalTrack has recorded.",
        description:
            "Read the price history ZalTrack has recorded for a Zalando article " +
            "reference: lowest, highest and average price over the period, and " +
            "the dated price points with stock. Empty when nobody tracks the " +
            "article yet.",
        docsUrl: "https://www.zaltrack.dev/docs",
        categories: ["zalando"],
        notes: [
            "Free; up to 600 reads an hour. The free plan reads the last 30 days and counts each call toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/history" },
    input: { schema: { queryParams: zZalTrackHistoryQueryParams } },
});
