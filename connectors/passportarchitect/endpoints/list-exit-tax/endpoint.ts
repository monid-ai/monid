import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/exit-tax — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With an Exit Tax",
        summary: "List countries that tax unrealised gains when you leave.",
        description:
            "Countries where ending tax residence can tax gains not yet " +
            "realised, with who is caught, the thresholds and any " +
            "deferral in the qualifier.",
        notes: [
            "Plain yes answers come first, then conditional ones; the " +
            "qualifier gives the condition.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/exit-tax" },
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
