import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/no-income-tax — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With No Income Tax",
        summary: "List countries with no personal income tax.",
        description:
            "Countries and territories whose top personal income tax " +
            "rate is zero, each with the date verified and any " +
            "remaining charge, such as a payroll levy, in the " +
            "qualifier.",
        notes: [
            "Social security, payroll or business taxes can still " +
            "apply.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/no-income-tax" },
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
