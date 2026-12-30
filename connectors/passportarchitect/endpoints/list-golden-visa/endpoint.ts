import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/golden-visa — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With a Golden Visa",
        summary: "List countries that offer residence by investment, with " +
            "entry prices.",
        description:
            "Countries where an investment can lead to residence, with " +
            "the entry price or condition in the qualifier and the " +
            "named programmes.",
        notes: [
            "Plain yes answers come first, then conditional ones; the " +
            "qualifier gives the condition.",
            "Citizenship by investment is a separate list.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/golden-visa" },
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
