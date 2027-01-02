import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /v1/programmes/compare — whole records side by side. Priced as the
 *  separate records would be. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Visa Programmes",
        summary: "Compare two or three residence visas on income, " +
            "investment, terms and family.",
        description: "The full records of two or three named residence " +
            "programmes side by side: minimum income, savings or " +
            "investment, eligibility, permit length, presence rules, " +
            "work rights, family members, fees and the path to " +
            "permanent residence or citizenship, each only where it was " +
            "verified. Ids are free from " +
            "passportarchitect#v1/programmes, by country.",
        notes: [
            "Amounts are in each programme's own currency.",
            "Name each programme once. An unknown id answers 404 and is " +
            "not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/programmes/compare" },
    input: {
        schema: {
            queryParams: z.object({
                ids: z.string().regex(
                    /^[a-z]{2}-[a-z0-9-]{1,60}(?:,[a-z]{2}-[a-z0-9-]{1,60}){1,2}$/,
                ).describe(
                    "Two or three programme ids, comma separated, such as " +
                        "pt-d8,es-international-telework.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "programmes compared",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.ids.split(",").length },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.len(data.output, "$.data.programmes"),
            },
        }),
    },
});
