import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/no-crypto-tax — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With No Crypto Tax",
        summary: "List countries that do not tax private crypto gains.",
        description:
            "Countries where a resident individual's gains on crypto " +
            "held as a private investment are not taxed, each with " +
            "whether it has a wealth tax.",
        notes: [
            "Trading on the scale of a business can still be taxed as " +
            "income. Countries that exempt gains only in some cases are " +
            "not listed.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/no-crypto-tax" },
    input: {
        schema: { queryParams: z.object({ limit: zListLimit }).strict() },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries listed",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});
