import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/indices/snapshot/{symbol}: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Index Snapshot",
        summary: "Get the last price, bid, ask, previous close and daily " +
            "change of one stock index.",
        description:
            "One stock index at a glance: the current bid and ask, the " +
            "last price with its time, the previous close, and the change " +
            "since it in price and percent. Covers stock indices of the " +
            "Americas, Europe, the Middle East and Asia Pacific. Pick it " +
            "over tickerlayer#v1/indices/quote/{symbol} when the task " +
            "asks how much the price moved; the quote alone costs half. " +
            "For earlier prices use " +
            "tickerlayer#v1/indices/agg/{symbol}/{multiplier}/{timespan}/{from}/{to}. " +
            "tickerlayer#v1/indices/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/indices/snapshot/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zSymbol.describe(
                    "Index code, e.g. US500, US100, UK100, DE40 or JP225.",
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
