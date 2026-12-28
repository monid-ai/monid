import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTradingviewSymbolQueryParams } from "./schema/inputs.ts";

/** GET /tradingview/symbol — 2 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Symbol quote and key figures (TradingView)",
        summary:
            "Get one symbol's price, change, volume, performance, market cap, P/E, dividend yield and technical rating from TradingView.",
        docsUrl: "https://crawlora.net/docs/tradingview/tradingview-symbol",
        categories: ["equities"],
        notes: [
            "2 Crawlora credits per successful call. No match is a 404 and is not billed.",
            "market_cap_basic and other company figures are in fundamental_currency_code, which can differ from the trading currency.",
        ],
    },
    request: { method: "GET", path: "/tradingview/symbol" },
    input: { schema: { queryParams: zTradingviewSymbolQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
