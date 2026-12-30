import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/us-license-exchange — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries That Exchange a US Driving Licence",
        summary: "List countries where a US driving licence can be swapped " +
            "for a local one.",
        description: "Countries where a US citizen who becomes resident can " +
            "exchange a US driving licence without the full test, each " +
            "with the driving side.",
        notes: [
            "Plain yes answers come first, then conditional ones; the " +
            "qualifier gives the condition.",
            "Ordinary car licences only. The answer can depend on the " +
            "issuing US state.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/us-license-exchange" },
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
