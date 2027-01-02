import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFields } from "../../schema/common.ts";

/** GET /v1/compare — the same fields for two to ten countries. Priced per
 *  country, so a comparison costs what the separate lookups would. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Countries",
        summary: "Compare two to ten countries on up to five dated facts.",
        description: "The same one to five fields for two to ten " +
            "countries, in the order given, each verified value with " +
            "its date and any qualification. Suited to choosing " +
            "between destinations on tax rates, years to citizenship or " +
            "available visa routes. It returns the facts and does not rank " +
            "or recommend. For one country use " +
            "passportarchitect#v1/matrix/countries/{iso2}.",
        notes: [
            "Charged per country compared.",
            "Name each country once; a repeated code is refused with 400 " +
            "and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare" },
    input: {
        schema: {
            queryParams: z.object({
                countries: z.string()
                    .regex(/^[A-Za-z]{2}(?:,[A-Za-z]{2}){1,9}$/)
                    .describe(
                        "Two to ten ISO 3166-1 alpha-2 codes, comma " +
                            "separated, such as PT,ES,IT.",
                    ),
                fields: zFields,
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries compared",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: data.input.queryParams.countries.split(",").length,
            },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data.countries") },
        }),
    },
});
