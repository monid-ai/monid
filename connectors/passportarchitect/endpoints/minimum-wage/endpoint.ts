import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/minimum-wage — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Minimum Wage by Country",
        summary: "Get a country's gross monthly minimum wage in local " +
            "currency.",
        description:
            "The general minimum wage of one country as a gross monthly " +
            "figure in local currency, with the currency code and " +
            "whether a 13th month salary is required.",
        notes: [
            "A null wage has a `display` that says what applies, such " +
            "as wages set by sector.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/minimum-wage" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "minimum wage",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
