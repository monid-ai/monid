import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/commodities/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Commodity Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one commodity.",
        description:
            "One commodity at a glance: the current bid and ask, the last " +
            "price with its time, the previous close, and the change " +
            "since it in price and percent. Covers precious and " +
            "industrial metals, crude oil, natural gas, grains and soft " +
            "commodities. Pick it over " +
            "tickerlayer#v1/commodities/quote/{symbol} when the task asks " +
            "how much the price moved; the quote alone costs half. For " +
            "earlier prices use " +
            "tickerlayer#v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}. " +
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
        ],
    },
    request: { method: "GET", path: "/v1/commodities/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zSymbol.describe(
                    "Commodity code, e.g. XAUUSD (gold), XAGUSD (silver), " +
                        "WTIUSD or BRENTUSD (crude oil), NGASUSD (natural " +
                        "gas).",
                ),
            }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});
