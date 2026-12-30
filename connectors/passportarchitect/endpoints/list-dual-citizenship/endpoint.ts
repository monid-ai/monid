import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/dual-citizenship — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries That Allow Dual Citizenship",
        summary: "List countries where a new citizen can keep their first " +
            "passport.",
        description:
            "Countries where a person who becomes a citizen can keep " +
            "the citizenship already held, each with the years of " +
            "residence needed.",
        notes: [
            "Plain yes answers come first, then conditional ones; the " +
            "qualifier gives the condition.",
            "Answered for a US citizen. It does not say what the other " +
            "country's law does.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/dual-citizenship" },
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
