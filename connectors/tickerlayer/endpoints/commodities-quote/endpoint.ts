import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/commodities/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Commodity Quote",
        summary: "Get the latest bid and ask of one commodity.",
        description:
            "The latest bid and ask of one commodity, with sizes and the " +
            "observation time. Covers precious and industrial metals, " +
            "crude oil, natural gas, grains and soft commodities. Returns " +
            "`bid`, `ask`, `bid_size`, `ask_size` and `timestamp` (Unix " +
            "milliseconds). It has no last trade and no daily change: use " +
            "tickerlayer#v1/commodities/snapshot/{symbol} for those. " +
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
    request: { method: "GET", path: "/v1/commodities/quote/{symbol}" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
