import { defineEndpoint } from "@shared/core";
import { zBrickTrackSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — Find LEGO sets by name, theme or set number.
 *
 * Billing: Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "BrickTrack Search",
        summary: "Find LEGO sets by name, theme or set number.",
        description:
            "Find official LEGO sets by name, theme or the start of a set number " +
            "(up to 20, the biggest first). The price is null in the results: a " +
            "set's price is read once it is tracked.",
        docsUrl: "https://www.bricktrack.dev/docs",
        categories: ["lego"],
        notes: [
            "Free; up to 30 searches an hour. On the free plan each call counts toward 200 requests a month.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zBrickTrackSearchQueryParams } },
});
