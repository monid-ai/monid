import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/crypto/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Crypto Quote",
        summary: "Get the latest bid and ask of one crypto pair.",
        description:
            "The latest bid and ask of one crypto pair, with sizes and " +
            "the observation time. Covers crypto pairs quoted in US " +
            "dollars. Returns `bid`, `ask`, `bid_size`, `ask_size` and " +
            "`timestamp` (Unix milliseconds). It has no last trade and no " +
            "daily change: use tickerlayer#v1/crypto/snapshot/{symbol} " +
            "for those. tickerlayer#v1/crypto/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["token-prices"],
    },
    request: { method: "GET", path: "/v1/crypto/quote/{symbol}" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
