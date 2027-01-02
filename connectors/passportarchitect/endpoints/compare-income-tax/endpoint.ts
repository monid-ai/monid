import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/income-tax — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Income Tax Between Countries",
        summary: "Compare personal income tax, bands and residence rules " +
            "across countries.",
        description:
            "Top income tax rate, national bands, treatment of foreign " +
            "income, the days that make a person tax resident, regimes " +
            "for new residents and employee social security, side by " +
            "side for two to ten countries, each value with its date " +
            "and any qualification. It sets out facts and does not " +
            "score or recommend. For chosen fields use " +
            "passportarchitect#v1/compare.",
        notes: [
            "Bands are national and in local currency.",
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/income-tax" },
    input: {
        schema: { queryParams: z.object({ countries: zCountries }).strict() },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries compared",
            consumes: { credit: "default", amount: 2 },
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
