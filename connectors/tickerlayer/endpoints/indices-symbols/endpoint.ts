import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/indices/symbols: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Index Symbols",
        summary: "List every stock index code TickerLayer serves, with its " +
            "name.",
        description:
            "The list of stock indices TickerLayer serves: stock indices " +
            "of the Americas, Europe, the Middle East and Asia Pacific. " +
            "Returns one row per code with `symbol` and `name`, and takes " +
            "no parameters. It carries no prices: pass a code to " +
            "tickerlayer#v1/indices/quote/{symbol} for the current bid " +
            "and ask or to " +
            "tickerlayer#v1/indices/agg/{symbol}/{multiplier}/{timespan}/{from}/{to} " +
            "for history.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/indices/symbols" },
    input: {
        schema: { queryParams: zNoQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});
