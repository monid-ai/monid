import { defineEndpoint } from "@shared/core";
import { zTrendiqAnalyzeBody } from "./schema/inputs.ts";

/**
 * Trend IQ Analyze — `POST https://trendiq.net/api/v1/partner/analyze`.
 *
 * One synchronous call: Trend IQ reads the market's last 300 candles from
 * Hyperliquid and runs its chart analysis on them. 200 is a usable plan
 * (one of six signals, stop and target on the right sides of the entry);
 * 404 is a market Hyperliquid does not list; 422 is a request it cannot
 * serve or a chart with no usable plan; 429 is busy or over the day's
 * limit; 5xx/504 is a failure. Only 200 bills.
 *
 * PUBLIC identity is pinned (design D22): the vendor path's
 * `/api/v1/partner` prefix is transport plumbing.
 *
 * OUTPUT: the plan fields an agent acts on. Trend IQ's own bookkeeping
 * (`analysisMeta`, request and history ids) and the drawing data its app
 * renders (`chartFigure`, `patternEngine`, ...) are left out.
 */
export default defineEndpoint({
    meta: {
        displayName: "Trend IQ Trade Plan",
        summary:
            "AI technical analysis of one market and timeframe, returned as a trade plan with entry, stop, target and reasons.",
        description: "Give a Hyperliquid market and a timeframe; Trend IQ " +
            "reads its last 300 candles and returns one trade plan. " +
            "signal is buy_immediate, buy_pullback, buy_breakout, " +
            "sell_immediate, sell_bounce or sell_breakdown; entry, " +
            "stopLoss and takeProfit are prices (partialTakeProfit when " +
            "the chart has a level worth banking part of the position " +
            "at); currentPrice is the last close, so a pullback or " +
            "breakout entry is a level to wait for, not the market " +
            "price. rewardRatio and riskPercent size the trade; summary " +
            "and reasons explain it in userLanguage; priceLines are the " +
            "support and resistance levels drawn on the chart. symbol " +
            "is Hyperliquid's name: BTC, ETH, SOL, kPEPE, or a builder " +
            "dex market like xyz:NVDA, xyz:TSLA, xyz:GOLD, xyz:SP500. " +
            "tradeType swing (default) plans for days, scalp for hours. " +
            "Unknown markets return 404; a chart without a clear setup " +
            "returns 422 and is not billed. Not investment advice.",
        categories: ["crypto-signals", "equities"],
        notes: [
            "$0.50 per plan returned (HTTP 200); 404, 422, 429 and " +
            "errors are free. A run takes 5-60 seconds; Trend IQ " +
            "answers within 90 seconds or returns 504.",
        ],
    },
    endpoint: "/v1/analyze",
    request: { method: "POST", path: "/api/v1/partner/analyze" },
    input: {
        schema: {
            body: zTrendiqAnalyzeBody.extend({
                symbol: zTrendiqAnalyzeBody.shape.symbol.regex(
                    /^(?:[A-Za-z][A-Za-z0-9]{0,7}:)?[A-Za-z0-9]{1,20}$/,
                ),
            }),
        },
    },
    output: {
        fromResponse: ({ data }) => {
            const out = data.output;
            if (out === null || typeof out !== "object" || Array.isArray(out)) {
                return out;
            }
            const keep = [
                "symbol",
                "displayName",
                "marketType",
                "currency",
                "timeframe",
                "tradeType",
                "strategy",
                "signal",
                "trend",
                "entry",
                "currentPrice",
                "stopLoss",
                "takeProfit",
                "partialTakeProfit",
                "rewardRatio",
                "riskPercent",
                "summary",
                "reasons",
                "priceLines",
            ];
            return Object.fromEntries(
                Object.entries(out).filter((entry) => keep.includes(entry[0])),
            );
        },
    },
});
