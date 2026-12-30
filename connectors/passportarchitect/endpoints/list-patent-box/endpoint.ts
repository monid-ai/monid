import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/patent-box — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With a Patent Box",
        summary: "List countries that tax income from patents and IP at a " +
            "reduced rate.",
        description:
            "Countries with a national patent, IP or innovation box, " +
            "with its main terms in the qualifier and the headline " +
            "corporate rate beside it.",
        notes: [
            "Regimes open only in free zones are not counted.",
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/patent-box" },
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
