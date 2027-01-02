import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/no-dividend-tax — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With No Dividend Tax",
        summary: "List countries where a resident pays no personal tax on " +
            "dividends.",
        description:
            "Countries where the top personal rate on a dividend from a " +
            "listed local company is zero, after credit for tax the " +
            "company paid, each with whether it has a wealth tax.",
        notes: [
            "The company may already have paid tax on the profit, and " +
            "foreign dividends can differ; see the qualifier.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/no-dividend-tax" },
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
