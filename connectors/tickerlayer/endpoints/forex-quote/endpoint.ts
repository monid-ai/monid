import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/forex/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Forex Quote",
        summary: "Get the latest bid and ask of one currency pair.",
        description:
            "The latest bid and ask of one currency pair, with sizes and " +
            "the observation time. Covers major, minor and " +
            "emerging-market currency pairs. Returns `bid`, `ask`, " +
            "`bid_size`, `ask_size` and `timestamp` (Unix milliseconds). " +
            "It has no last trade and no daily change: use " +
            "tickerlayer#v1/forex/snapshot/{symbol} for those. " +
            "tickerlayer#v1/forex/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["forex"],
    },
    request: { method: "GET", path: "/v1/forex/quote/{symbol}" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
