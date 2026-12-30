import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zStockSymbol } from "../../schema/common.ts";

/** GET /v1/stocks/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Stock Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one stock.",
        description:
            "One stock at a glance: the current bid and ask, the last " +
            "price with its time, the previous close, and the change " +
            "since it in price and percent. Covers US and international " +
            "stocks. Pick it over tickerlayer#v1/stocks/quote/{symbol} " +
            "when the task asks how much the price moved; the quote alone " +
            "costs half. For earlier prices use " +
            "tickerlayer#v1/stocks/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/stocks/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zStockSymbol.describe(
                    "Country code, a colon and the ticker, e.g. US:KO, " +
                        "DE:BMW, TR:THYAO or HK:0700. A bare ticker is " +
                        "refused.",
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
