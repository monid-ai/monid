import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/etfs/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "ETF Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one ETF.",
        description:
            "One ETF at a glance: the current bid and ask, the last price " +
            "with its time, the previous close, and the change since it " +
            "in price and percent. Covers exchange-traded funds. Pick it " +
            "over tickerlayer#v1/etfs/quote/{symbol} when the task asks " +
            "how much the price moved; the quote alone costs half. For " +
            "earlier prices use " +
            "tickerlayer#v1/etfs/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/etfs/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zSymbol.describe(
                    "Fund ticker without a country prefix, or a generic " +
                        "code such as US500ETF or USGOLD.",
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
