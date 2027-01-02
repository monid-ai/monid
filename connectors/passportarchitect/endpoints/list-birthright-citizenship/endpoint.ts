import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/birthright-citizenship — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Birthright Citizenship Countries",
        summary: "List countries where a child born there can become a " +
            "citizen.",
        description: "Countries that give citizenship at birth whatever the " +
            "parents' status, then those that do so on a condition, " +
            "such as a parent's legal residence.",
        notes: [
            "Plain yes answers come first, then conditional ones; the " +
            "qualifier gives the condition.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/birthright-citizenship" },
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
