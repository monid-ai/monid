import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/us-long-stay — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Long Visa-Free Stays for US Passports",
        summary: "List countries where US citizens can stay 180 days or more " +
            "without a visa.",
        description:
            "Countries where an ordinary US passport holder can stay " +
            "180 days or longer as a tourist without a visa obtained in " +
            "advance, longest first.",
        notes: [
            "US passports only. A visitor stay gives no right to work, " +
            "and long stays can create tax residence.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/us-long-stay" },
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
