import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/citizenship — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Citizenship Rules by Country",
        summary: "Get a country's years to citizenship, dual citizenship and " +
            "birthright rules.",
        description: "How one country grants citizenship: years of residence " +
            "before naturalisation, whether another citizenship can be " +
            "kept, whether a language is required, whether citizenship " +
            "by investment is open, and whether a child born there to " +
            "foreign parents becomes a citizen. Suited to " +
            "second-passport research.",
        notes: [
            "Dual citizenship is answered for a US citizen. Exemptions " +
            "for other nationalities are in the qualifier.",
            "Routes by ancestry or marriage are not covered.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/citizenship" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "citizenship facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
