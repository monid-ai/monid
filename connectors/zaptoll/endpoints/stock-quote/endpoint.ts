import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollStockQuoteQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/stocks/quote — $0.003 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Stock Quote",
        summary: "Delayed US stock quotes for up to 5 tickers.",
        description:
            "Latest US stock quotes for 1 to 5 tickers in one call: price, change, day high and low, previous close, volume, exchange and market time. Prices are delayed up to 15 minutes and cached for up to 30 seconds. For information only, not investment advice. For crypto prices use zaptoll#crypto-quote.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["equities"],
    },
    endpoint: "/stock-quote",
    request: { method: "GET", path: "/v1/stocks/quote" },
    input: { schema: { queryParams: zZaptollStockQuoteQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.003 },
        },
    },
});
