import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTradingviewSymbolTechnicalsQueryParams } from "./schema/inputs.ts";

/** GET /tradingview/symbol/technicals — 2 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Technical analysis for a symbol (TradingView)",
        summary:
            "Get one symbol's technical rating, oscillators, moving averages and pivot points on a chosen timeframe from TradingView.",
        docsUrl:
            "https://crawlora.net/docs/tradingview/tradingview-symbol-technicals",
        categories: ["equities"],
        notes: [
            "2 Crawlora credits per successful call. No match is a 404 and is not billed.",
            "Recommend values run from -1 (strong sell) to 1 (strong buy).",
        ],
    },
    request: { method: "GET", path: "/tradingview/symbol/technicals" },
    input: { schema: { queryParams: zTradingviewSymbolTechnicalsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
