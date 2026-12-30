import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/forex/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Forex Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one currency pair.",
        description:
            "One currency pair at a glance: the current bid and ask, the " +
            "last price with its time, the previous close, and the change " +
            "since it in price and percent. Covers major, minor and " +
            "emerging-market currency pairs. Pick it over " +
            "tickerlayer#v1/forex/quote/{symbol} when the task asks how " +
            "much the price moved; the quote alone costs half. For " +
            "earlier prices use " +
            "tickerlayer#v1/forex/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}. " +
            "tickerlayer#v1/forex/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["forex"],
    },
    request: { method: "GET", path: "/v1/forex/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zSymbol.describe(
                    "Pair code, base currency first, e.g. EURUSD, GBPUSD " +
                        "or USDTRY.",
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
