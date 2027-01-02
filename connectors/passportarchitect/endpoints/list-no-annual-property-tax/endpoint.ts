import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/no-annual-property-tax — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With No Property Tax",
        summary: "List countries with no recurring tax on homes.",
        description: "Countries with no recurring national or local tax on " +
            "homes, each with whether a foreigner can buy one.",
        notes: [
            "Transfer taxes on purchase and municipal service charges " +
            "can still apply.",
            "Foreign ownership is answered for a US citizen who does " +
            "not live in the country.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/no-annual-property-tax" },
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
