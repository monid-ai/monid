import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zSymbol } from "../../schema/common.ts";

/** GET /v1/indices/quote/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Index Quote",
        summary: "Get the latest bid and ask of one stock index.",
        description:
            "The latest bid and ask of one stock index, with sizes and " +
            "the observation time. Covers stock indices of the Americas, " +
            "Europe, the Middle East and Asia Pacific. Returns `bid`, " +
            "`ask`, `bid_size`, `ask_size` and `timestamp` (Unix " +
            "milliseconds). It has no last trade and no daily change: use " +
            "tickerlayer#v1/indices/snapshot/{symbol} for those. " +
            "tickerlayer#v1/indices/symbols lists the codes.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/v1/indices/quote/{symbol}" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
