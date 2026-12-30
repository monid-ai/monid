import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/forex/symbols: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Forex Symbols",
        summary: "List every currency pair code TickerLayer serves, with its " +
            "name.",
        description:
            "The list of currency pairs TickerLayer serves: major, minor " +
            "and emerging-market currency pairs. Returns one row per code " +
            "with `symbol` and `name`, and takes no parameters. It " +
            "carries no prices: pass a code to " +
            "tickerlayer#v1/forex/quote/{symbol} for the current bid and " +
            "ask or to " +
            "tickerlayer#v1/forex/agg/{symbol}/{multiplier}/{timespan}/{from}/{to} " +
            "for history.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["forex"],
    },
    request: { method: "GET", path: "/v1/forex/symbols" },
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
