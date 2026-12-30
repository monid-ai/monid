import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/us-tax-treaty — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get US Tax Treaty Status by Country",
        summary: "Get whether a country has a US tax treaty, totalization " +
            "and FATCA agreement.",
        description: "Whether an income tax treaty and a social security " +
            "totalization agreement with the United States are in force " +
            "for one country, and which model of FATCA agreement " +
            "applies.",
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/us-tax-treaty" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "US tax treaty status",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
