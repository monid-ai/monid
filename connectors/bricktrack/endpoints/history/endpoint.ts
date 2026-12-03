import { defineEndpoint } from "@shared/core";
import { zBrickTrackHistoryQueryParams } from "./schema/inputs.ts";

/**
 * GET /history — Read the price history BrickTrack has recorded.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "BrickTrack Price History",
        summary: "Read the price history BrickTrack has recorded.",
        description:
            "Read the price history BrickTrack has recorded for a LEGO set number " +
            "on a store: lowest, highest and average price over the period, and " +
            "the dated price points with stock. Empty when nobody tracks the set " +
            "yet.",
        docsUrl: "https://www.bricktrack.dev/docs",
        categories: ["lego"],
        notes: [
            "Free; up to 600 reads an hour. The free plan reads the last 30 days and counts each call toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/history" },
    input: { schema: { queryParams: zBrickTrackHistoryQueryParams } },
});
