import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/crypto/symbols: 0.02 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Crypto Symbols",
        summary: "List every crypto pair code TickerLayer serves, with its " +
            "name.",
        description:
            "The list of crypto pairs TickerLayer serves: crypto pairs " +
            "quoted in US dollars. Returns one row per code with `symbol` " +
            "and `name`, and takes no parameters. It carries no prices: " +
            "pass a code to tickerlayer#v1/crypto/quote/{symbol} for the " +
            "current bid and ask or to " +
            "tickerlayer#v1/crypto/agg/{symbol}/{multiplier}/{timespan}/{from}/{to} " +
            "for history.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["token-prices"],
    },
    request: { method: "GET", path: "/v1/crypto/symbols" },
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
