import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTradingviewSearchQueryParams } from "./schema/inputs.ts";

/** GET /tradingview/search — 2 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search symbols (TradingView)",
        summary:
            "Find stocks, funds, futures, forex, crypto, indices, bonds and options by ticker, name, ISIN or CUSIP on TradingView.",
        docsUrl: "https://crawlora.net/docs/tradingview/tradingview-search",
        categories: ["equities"],
        notes: [
            "2 Crawlora credits per successful call. An empty result is billed.",
        ],
    },
    request: { method: "GET", path: "/tradingview/search" },
    input: { schema: { queryParams: zTradingviewSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
