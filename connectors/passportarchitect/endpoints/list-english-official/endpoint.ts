import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/english-official — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With English as an Official Language",
        summary: "List countries where English is an official language.",
        description: "Countries and territories where English is an official " +
            "language, alone or with others.",
        notes: [
            "It does not measure how widely English is spoken " +
            "elsewhere.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/english-official" },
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
