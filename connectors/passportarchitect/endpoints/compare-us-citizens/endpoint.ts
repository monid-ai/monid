import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/us-citizens — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Countries for US Citizens",
        summary: "Compare visa-free days, US treaties and FATCA across " +
            "countries.",
        description:
            "Visa-free days on a US passport, tax treaty, totalization " +
            "agreement, FATCA and CRS status and driving licence " +
            "exchange, side by side for two to ten countries, each " +
            "value with its date and any qualification. It sets out " +
            "facts and does not score or recommend. For chosen fields " +
            "use passportarchitect#v1/compare.",
        notes: [
            "For US citizens and US passport holders only.",
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/us-citizens" },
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
