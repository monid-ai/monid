import { defineProvider, presets } from "@shared/core";

/**
 * ZapToll (zaptoll.com) — pay-per-call data for AI agents and people:
 * US stock and crypto quotes, US property, FEMA flood and wildfire
 * zones, US weather, and crypto token risk grades, over
 * `https://zaptoll.com/v1` with `Authorization: Bearer <key>`.
 *
 * Rate card (https://zaptoll.com/pricing, checked 2026-12-23): prepaid
 * credits, 1 credit = $0.001, priced per successful call. The pool is
 * US dollars. Every 2xx body reports what ZapToll actually charged in
 * `credits_charged` (0 for a free try, or when nothing was charged), so
 * `consolidate` settles on that receipt: dollars = credits_charged / 1000.
 * Failed, empty and invalid calls are not charged (4xx/5xx).
 */
export default defineProvider({
    name: "zaptoll",
    meta: {
        displayName: "ZapToll",
        summary:
            "Pay-per-call US stock and crypto quotes, property, flood and fire zones, and weather.",
        description: "ZapToll sells small pieces of live data per call: " +
            "delayed US stock quotes, live crypto quotes from Coinbase, US " +
            "property address checks with Census neighborhood figures, FEMA " +
            "flood zones, wildfire risk and California fire hazard zones, " +
            "National Weather Service forecasts and alerts, and a pre-trade " +
            "risk grade for crypto tokens and wallets. Prices are a fraction " +
            "of a cent to a few cents per call, and failed or empty answers " +
            "are not charged.",
        homepageUrl: "https://zaptoll.com",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["equities", "token-prices", "government-data"],
        notes: [
            "Prices are per successful call: stock quote, crypto quote and " +
            "weather forecast $0.003; flood zone and fire zone $0.010; " +
            "token verdict $0.020; property lookup $0.050.",
            "Every response reports credits_charged (1 credit = $0.001). " +
            "Errors (4xx/5xx) are not charged.",
            "Get a key with POST https://zaptoll.com/v1/keys (no account " +
            "or card needed).",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://zaptoll.com" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        /** ZapToll's own receipt: credits_charged on every 2xx body. */
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.credits_charged",
            );
            return {
                credits: {
                    ...(charged !== undefined
                        ? { default: charged / 1000 }
                        : {}),
                },
                output: data.output,
            };
        },
    },
});
