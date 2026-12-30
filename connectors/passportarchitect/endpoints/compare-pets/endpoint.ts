import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/pets — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Pet Import Rules Between Countries",
        summary: "Compare rabies test and quarantine rules for pets across " +
            "countries.",
        description:
            "Whether a dog or cat needs a rabies antibody test and any " +
            "days of quarantine, side by side for two to ten countries, " +
            "each value with its date and any qualification. It sets " +
            "out facts and does not score or recommend. For chosen " +
            "fields use passportarchitect#v1/compare.",
        notes: [
            "For pets arriving from the mainland United States under " +
            "the standard rules.",
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/pets" },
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
