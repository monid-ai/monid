import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBondSymbol, zNoQuery } from "../../schema/common.ts";

/** GET /v1/bond/last/{symbol}: 0.01 US dollars per call. */
export default defineEndpoint({
    meta: {
        displayName: "Government Bond Yield",
        summary: "Get the latest yield of one government bond maturity.",
        description: "The latest yield, in percent, of one government bond " +
            "maturity: US from 1 month to 30 years; Germany, Spain, " +
            "France, Italy and the UK from 1 to 30 years. Returns `rate`, " +
            "`unit` and the observation `date`. It is one value per day, " +
            "not an intraday quote, and there is no history on this " +
            "endpoint.",
        docsUrl: "https://tickerlayer.com/ai/x402",
        categories: ["macro"],
    },
    request: { method: "GET", path: "/v1/bond/last/{symbol}" },
    input: {
        schema: {
            pathParams: z.object({
                symbol: zBondSymbol.describe(
                    "Country code, a colon and the maturity, e.g. US:10Y, " +
                        "US:3M, DE:10Y or UK:2Y.",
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
