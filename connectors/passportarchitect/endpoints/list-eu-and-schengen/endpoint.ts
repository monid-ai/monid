import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/eu-and-schengen — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List EU and Schengen Countries",
        summary: "List EU and Schengen countries, with which of the two each " +
            "belongs to.",
        description:
            "Countries that are in both the EU and Schengen, then in " +
            "one of them only, each with its currency.",
        notes: [
            "Lists the members among the countries covered, not every " +
            "member.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/eu-and-schengen" },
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
