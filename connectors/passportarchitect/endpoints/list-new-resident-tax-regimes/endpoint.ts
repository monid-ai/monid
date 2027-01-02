import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/new-resident-tax-regimes — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Special Tax Regimes for New Residents",
        summary: "List countries with a flat tax or tax break for people who " +
            "move there.",
        description: "Countries where a named regime cuts the tax on a new " +
            "resident's income, such as a flat tax on foreign income or " +
            "a reduced rate for people moving to work. The qualifier " +
            "names the regime and its main terms.",
        notes: [
            "Answered for a US citizen moving to the country.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/new-resident-tax-regimes" },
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
