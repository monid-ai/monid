import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/crypto/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Crypto Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one crypto pair.",
        description:
            "One crypto pair at a glance: the current bid and ask, the " +
            "last price with its time, the previous close, and the change " +
            "since it in price and percent. Covers crypto pairs quoted in " +
            "US dollars. Pick it over " +
            "tickerlayer#v1/crypto/quote/{symbol} when the task asks how " +
            "much the price moved; the quote alone costs half. For " +
            "earlier prices use " +
            "tickerlayer#v1/crypto/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}. " +
            "tickerlayer#v1/crypto/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["token-prices"],
    },
    request: { method: "GET", path: "/v1/crypto/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zSymbol.describe(
                    "Pair code quoted in US dollars, e.g. BTCUSD or " +
                        "ETHUSD.",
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
