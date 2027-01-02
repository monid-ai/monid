import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/fast-citizenship — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Fastest Countries for Citizenship",
        summary: "List countries where citizenship takes five years or less, " +
            "fastest first.",
        description:
            "Countries where an adult with no special ties can apply " +
            "for citizenship after five years of residence or less, " +
            "fewest years first, each with whether a first citizenship " +
            "can be kept.",
        notes: [
            "Processing time is not included, and routes by ancestry, " +
            "marriage or investment are not counted.",
            "Dual citizenship is answered for a US citizen.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/fast-citizenship" },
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
