import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /v1/programmes/search — programme records of one type, any country.
 *  Priced per row. */
export default defineEndpoint({
    meta: {
        displayName: "Find Visa Programmes by Type",
        summary: "Find digital nomad, retirement, passive-income or investor " +
            "visas across countries.",
        description: "Named residence programmes of one type across 16 " +
            "countries, each with its country, status, one-line " +
            "summary, date verified and id. For income, investment and " +
            "terms pass the id to " +
            "passportarchitect#v1/programmes/{programme_id}.",
        notes: [
            "30 selected programmes are recorded. A country that is " +
            "missing is not proof that it has no such visa.",
        ],
    },
    request: { method: "GET", path: "/v1/programmes/search" },
    input: {
        schema: {
            queryParams: z.object({
                type: z.enum([
                    "remote_work",
                    "financial_independence",
                    "retirement",
                    "investment",
                ]).describe(
                    "remote_work is a digital nomad visa, financial_independence a passive-income visa, investment a golden visa.",
                ),
                status: z.enum(["open", "closed", "suspended"]).default("open"),
                limit: z.number().int().min(1).max(10).default(10).describe(
                    "Most programmes to return and pay for.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "programmes found",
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
