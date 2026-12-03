import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * ZalTrack (www.zaltrack.dev). Synchronous GET endpoints against
 * `https://www.zaltrack.dev/api/v1`, auth a `Bearer` token.
 *
 * Billing: The two reads here are free on ZalTrack: the vendor OpenAPI marks
 * searching and the price history "Free" (up to 30 searches and 600 history
 * reads an hour; on the free plan each call counts toward 200 requests a
 * month). ZalTrack's credits pay for tracking and price checks, which this
 * connector does not expose, so it declares no credit pool and every
 * endpoint is FREE. Both endpoints answered live on 2026-12-01.
 */
export default defineProvider({
    name: "zaltrack",
    meta: {
        displayName: "ZalTrack",
        summary: "Search Zalando stores and read a product's price history.",
        description:
            "A Zalando price tracking API: search a Zalando store (de, fr, it, " +
            "es, co.uk) for products with their article reference and price, and " +
            "read the price history ZalTrack has recorded for an article. Use it " +
            "to compare fashion products or check whether a Zalando price is a " +
            "good one.",
        homepageUrl: "https://www.zaltrack.dev",
        docsUrl: "https://www.zaltrack.dev/docs",
        categories: ["zalando"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.zaltrack.dev/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
