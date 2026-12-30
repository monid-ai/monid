import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zStockSymbol } from "../../schema/common.ts";

/** GET /v1/stocks/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Stock Quote",
        summary: "Get the latest bid and ask of one stock.",
        description:
            "The latest bid and ask of one stock, with sizes and the " +
            "observation time. Covers US and international stocks. " +
            "Returns `bid`, `ask`, `bid_size`, `ask_size` and `timestamp` " +
            "(Unix milliseconds). It has no last trade and no daily " +
            "change: use tickerlayer#v1/stocks/snapshot/{symbol} for " +
            "those.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/stocks/quote/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zStockSymbol.describe(
                    "Country code, a colon and the ticker, e.g. US:KO, " +
                        "DE:BMW, TR:THYAO or HK:0700. A bare ticker is " +
                        "refused.",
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
