import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/essentials — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Country Essentials",
        summary: "Compare currency, languages, time zones and more across " +
            "countries.",
        description:
            "Capital, currency, languages, time zones, dialling code, " +
            "driving side, emergency number, population, land area and " +
            "EU or Schengen membership, side by side for two to ten " +
            "countries, each value with its date and any qualification. " +
            "It sets out facts and does not score or recommend. For " +
            "chosen fields use passportarchitect#v1/compare.",
        notes: [
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/essentials" },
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
