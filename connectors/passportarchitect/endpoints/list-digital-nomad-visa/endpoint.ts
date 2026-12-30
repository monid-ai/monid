import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zListLimit } from "../../schema/common.ts";

/** GET /v1/lists/digital-nomad-visa — which countries. Priced per country listed. */
export default defineEndpoint({
    meta: {
        displayName: "List Countries With a Digital Nomad Visa",
        summary: "List countries with a remote-work visa, with the income " +
            "test.",
        description:
            "Countries with a visa open to people working remotely for " +
            "an employer or clients abroad, with the income test and " +
            "length of stay in the qualifier and the named programmes.",
        notes: [
            "Covers the 66 countries and territories in the dataset. " +
            "`meta.matched` is the full count, and `meta.not_verified` " +
            "names any country whose answer is not verified.",
        ],
    },
    request: { method: "GET", path: "/v1/lists/digital-nomad-visa" },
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
