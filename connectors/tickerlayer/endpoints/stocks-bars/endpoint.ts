import { defineEndpoint } from "@shared/core";
import {
    BARS_NOTES,
    barsUsage,
    zBarsPath,
    zBarsQuery,
} from "../../schema/bars.ts";
import { zStockSymbol } from "../../schema/common.ts";

/** GET /v1/stocks/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}: 0.03, 0.05 or 0.10 US dollars per call, by `limit`. */
export default defineEndpoint({
    meta: {
        displayName: "Stock Historical Bars",
        summary: "Get historical OHLCV bars of one stock, from 1 minute to 1 " +
            "day.",
        description:
            "Historical open, high, low, close and volume bars of one " +
            "stock between two dates, at 1, 5 or 15 minutes, 1 or 4 " +
            "hours, or 1 day. Covers US and international stocks. Returns " +
            "`results` (`o`, `h`, `l`, `c`, `v`, and `t`, the bar's start " +
            "in Unix milliseconds) and `next_offset` for the next page. " +
            "For the current price use " +
            "tickerlayer#v1/stocks/quote/{symbol}.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
        notes: [
            ...BARS_NOTES,
        ],
    },
    request: {
        method: "GET",
        path: "/v1/stocks/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}",
    },
    input: {
        schema: {
            pathParams: zBarsPath.extend({
                symbol: zStockSymbol.describe(
                    "Country code, a colon and the ticker, e.g. US:KO, " +
                        "DE:BMW, TR:THYAO or HK:0700. A bare ticker is " +
                        "refused.",
                ),
            }),
            queryParams: zBarsQuery.extend({
                limit: zBarsQuery.shape.limit.unwrap().default(500),
            }),
        },
    },
    usage: barsUsage,
});
