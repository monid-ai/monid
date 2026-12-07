import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * PriceBell (www.pricebell.dev). Synchronous GET endpoints against
 * `https://www.pricebell.dev/api/v1`, auth a `Bearer` token.
 *
 * Billing: The two reads here are free on PriceBell: the vendor OpenAPI says
 * searching Google Shopping is "Free" (up to 30 searches an hour) and that a
 * price history uses no credit (up to 600 reads an hour); on the free plan
 * each call counts toward 200 API requests a month. PriceBell's credits
 * (1 credit = one price check of one product in one country, per
 * https://www.pricebell.dev/pricing) pay for tracking and price checks,
 * which this connector does not expose, so it declares no credit pool and
 * every endpoint is FREE.
 */
export default defineProvider({
    name: "pricebell",
    meta: {
        displayName: "PriceBell",
        summary:
            "Search Google Shopping in 33 countries and read a product's price history.",
        description:
            "A Google Shopping price tracking API: search Google Shopping in " +
            "33 countries for products with their Google product ID, price, " +
            "rating and review count, and read the price history PriceBell " +
            "has recorded for a product ID in one country. Use it to compare " +
            "products or check whether a price is a good one.",
        homepageUrl: "https://www.pricebell.dev",
        docsUrl: "https://www.pricebell.dev/docs",
        categories: ["google-shopping"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.pricebell.dev/api/v1" },
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
