import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Watchlog (www.watchlog.dev). Synchronous GET endpoints against
 * `https://www.watchlog.dev/api/v1`, auth a `Bearer` token.
 *
 * Billing: The two reads here are free on Watchlog: the vendor OpenAPI marks
 * searching and the price history "Free" (up to 30 searches and 600 history
 * reads an hour; on the free plan each call counts toward 200 requests a
 * month). Watchlog's credits pay for tracking and price checks, which this
 * connector does not expose, so it declares no credit pool and every
 * endpoint is FREE. Both endpoints answered live on 2026-12-01.
 */
export default defineProvider({
    name: "watchlog",
    meta: {
        displayName: "Watchlog",
        summary: "Search the watch market and read a watch's price history.",
        description:
            "A watch price tracking API: search the watch market for models by " +
            "reference number (with the lowest asking price) and for single " +
            "listings, and read the price history Watchlog has recorded for a " +
            "reference, new or pre-owned, by sellers' region. Use it to check " +
            "whether a luxury watch price is a good one.",
        homepageUrl: "https://www.watchlog.dev",
        docsUrl: "https://www.watchlog.dev/docs",
        categories: ["watches"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.watchlog.dev/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
