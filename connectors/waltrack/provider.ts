import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Waltrack (www.waltrack.dev). Synchronous GET endpoints against
 * `https://www.waltrack.dev/api/v1`, auth a `Bearer` token.
 *
 * Billing: The two reads here are free on Waltrack: the vendor OpenAPI marks
 * searching and the price history "Free" (up to 30 searches and 600 history
 * reads an hour; on the free plan each call counts toward 200 requests a
 * month). Waltrack's credits pay for tracking and price checks, which this
 * connector does not expose, so it declares no credit pool and every
 * endpoint is FREE. Both endpoints answered live on 2026-12-01.
 */
export default defineProvider({
    name: "waltrack",
    meta: {
        displayName: "Waltrack",
        summary: "Search walmart.com and read a product's price history.",
        description:
            "A Walmart price tracking API: search walmart.com for products with " +
            "their item ID, price, rating and review count, and read the price " +
            "history Waltrack has recorded for an item. Use it to compare " +
            "products or check whether a Walmart price is a good one.",
        homepageUrl: "https://www.waltrack.dev",
        docsUrl: "https://www.waltrack.dev/docs",
        categories: ["walmart"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.waltrack.dev/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
