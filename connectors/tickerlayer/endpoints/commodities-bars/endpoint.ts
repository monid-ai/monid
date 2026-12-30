import { defineEndpoint } from "@shared/core";
import {
    BARS_NOTES,
    barsUsage,
    zBarsPath,
    zBarsQuery,
} from "../../schema/bars.ts";
import { zSymbol } from "../../schema/common.ts";

/** GET /v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}: 0.03, 0.05 or 0.10 US dollars per call, by `limit`. */
export default defineEndpoint({
    meta: {
        displayName: "Commodity Historical Bars",
        summary:
            "Get historical OHLCV bars of one commodity, from 1 minute to " +
            "1 day.",
        description:
            "Historical open, high, low, close and volume bars of one " +
            "commodity between two dates, at 1, 5 or 15 minutes, 1 or 4 " +
            "hours, or 1 day. Covers precious and industrial metals, " +
            "crude oil, natural gas, grains and soft commodities. Returns " +
            "`results` (`o`, `h`, `l`, `c`, `v`, and `t`, the bar's start " +
            "in Unix milliseconds) and `next_offset` for the next page. " +
            "For the current price use " +
            "tickerlayer#v1/commodities/quote/{symbol}. " +
            "tickerlayer#v1/commodities/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["commodities"],
        notes: [
            "Each code is priced in its market's usual unit: precious " +
            "metals in US dollars per troy ounce, crude oil per barrel, " +
            "NGASUSD per MMBtu, COPPERUSD per pound; grains in US cents " +
            "per bushel; SUGARUSD, COFFEEUSD and COTTONUSD in US cents " +
            "per pound (540 means 5.40 dollars). Full table: " +
            "https://tickerlayer.com/docs/products/commodities",
            ...BARS_NOTES,
        ],
    },
    request: {
        method: "GET",
        path:
            "/v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}",
    },
    input: {
        schema: {
            pathParams: zBarsPath.extend({
                symbol: zSymbol.describe(
                    "Commodity code, e.g. XAUUSD (gold), XAGUSD (silver), " +
                        "WTIUSD or BRENTUSD (crude oil), NGASUSD (natural " +
                        "gas).",
                ),
            }),
            queryParams: zBarsQuery.extend({
                limit: zBarsQuery.shape.limit.unwrap().default(500),
            }),
        },
    },
    usage: barsUsage,
});
