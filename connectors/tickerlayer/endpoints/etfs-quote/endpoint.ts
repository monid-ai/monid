import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/etfs/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "ETF Quote",
        summary: "Get the latest bid and ask of one ETF.",
        description: "The latest bid and ask of one ETF, with sizes and the " +
            "observation time. Covers exchange-traded funds. Returns " +
            "`bid`, `ask`, `bid_size`, `ask_size` and `timestamp` (Unix " +
            "milliseconds). It has no last trade and no daily change: use " +
            "tickerlayer#v1/etfs/snapshot/{symbol} for those.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/etfs/quote/{symbol}" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
