import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/commodities/symbols: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Commodity Symbols",
        summary: "List every commodity code TickerLayer serves, with its name.",
        description:
            "The list of commodities TickerLayer serves: precious and " +
            "industrial metals, crude oil, natural gas, grains and soft " +
            "commodities. Returns one row per code with `symbol` and " +
            "`name`, and takes no parameters. It carries no prices: pass " +
            "a code to tickerlayer#v1/commodities/quote/{symbol} for the " +
            "current bid and ask or to " +
            "tickerlayer#v1/commodities/agg/{symbol}/{multiplier}/{timespan}/{from}/{to} " +
            "for history.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["commodities"],
    },
    request: { method: "GET", path: "/v1/commodities/symbols" },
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
