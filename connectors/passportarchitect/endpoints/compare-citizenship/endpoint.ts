import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/citizenship — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Citizenship Rules Between Countries",
        summary: "Compare years to citizenship and dual citizenship across " +
            "countries.",
        description: "Years to citizenship, dual citizenship, language " +
            "requirement, citizenship by investment and birthright " +
            "citizenship, side by side for two to ten countries, each " +
            "value with its date and any qualification. It sets out " +
            "facts and does not score or recommend. For chosen fields " +
            "use passportarchitect#v1/compare.",
        notes: [
            "Dual citizenship is answered for a US citizen.",
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/citizenship" },
    input: {
        schema: { queryParams: z.object({ countries: zCountries }).strict() },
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
