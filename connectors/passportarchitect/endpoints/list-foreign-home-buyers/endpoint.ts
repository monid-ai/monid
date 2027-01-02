import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/foreign-home-buyers — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries Where Foreigners Can Buy Property",
        summary: "List countries where a foreigner can buy a home like a " +
            "citizen.",
        description:
            "Countries where a foreign national can buy a home in their " +
            "own name on the same terms as a citizen, each with the " +
            "transfer tax a buyer pays.",
        notes: [
            "Answered for a US citizen who does not live in the " +
            "country. Countries that require a permit or limit what can " +
            "be bought are not listed.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/foreign-home-buyers" },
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
