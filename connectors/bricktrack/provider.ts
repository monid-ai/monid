import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * BrickTrack (www.bricktrack.dev). Synchronous GET endpoints against
 * `https://www.bricktrack.dev/api/v1`, auth a `Bearer` token.
 *
 * Billing: The two reads here are free on BrickTrack: the vendor OpenAPI marks
 * searching and the price history "Free" (up to 30 searches and 600 history
 * reads an hour; on the free plan each call counts toward 200 requests a
 * month). BrickTrack's credits pay for tracking and price checks, which this
 * connector does not expose, so it declares no credit pool and every
 * endpoint is FREE. Both endpoints answered live on 2026-12-01.
 */
export default defineProvider({
    name: "bricktrack",
    meta: {
        displayName: "BrickTrack",
        summary: "Find LEGO sets and read a set's price history.",
        description:
            "A LEGO price tracking API: find official LEGO sets by name, theme or " +
            "set number, and read the price history BrickTrack has recorded for a " +
            "set on the LEGO stores (com, co.uk, de, fr). Use it to find a set " +
            "number or check whether a LEGO price is a good one.",
        homepageUrl: "https://www.bricktrack.dev",
        docsUrl: "https://www.bricktrack.dev/docs",
        categories: ["lego"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.bricktrack.dev/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
