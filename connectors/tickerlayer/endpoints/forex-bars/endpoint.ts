import { defineEndpoint } from "@shared/core";
import {
    BARS_NOTES,
    barsUsage,
    zBarsPath,
    zBarsQuery,
} from "../../schema/bars.ts";
import { zSymbol } from "../../schema/common.ts";

/** GET /v1/forex/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}: 0.03, 0.05 or 0.10 US dollars per call, by `limit`. */
export default defineEndpoint({
    meta: {
        displayName: "Forex Historical Bars",
        summary: "Get historical OHLCV bars of one currency pair, from 1 " +
            "minute to 1 day.",
        description:
            "Historical open, high, low, close and volume bars of one " +
            "currency pair between two dates, at 1, 5 or 15 minutes, 1 or " +
            "4 hours, or 1 day. Covers major, minor and emerging-market " +
            "currency pairs. Returns `results` (`o`, `h`, `l`, `c`, `v`, " +
            "and `t`, the bar's start in Unix milliseconds) and " +
            "`next_offset` for the next page. For the current price use " +
            "tickerlayer#v1/forex/quote/{symbol}. " +
            "tickerlayer#v1/forex/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["forex"],
        notes: [
            ...BARS_NOTES,
        ],
    },
    request: {
        method: "GET",
        path: "/v1/forex/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}",
    },
    input: {
        schema: {
            pathParams: zBarsPath.extend({
                symbol: zSymbol.describe(
                    "Pair code, base currency first, e.g. EURUSD, GBPUSD " +
                        "or USDTRY.",
                ),
            }),
            queryParams: zBarsQuery.extend({
                limit: zBarsQuery.shape.limit.unwrap().default(500),
            }),
        },
    },
    usage: barsUsage,
});
