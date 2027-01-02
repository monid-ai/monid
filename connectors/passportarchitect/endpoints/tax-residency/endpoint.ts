import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/tax-residency — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Tax Residency Rules by Country",
        summary: "Get the days that make you tax resident and how foreign " +
            "income is taxed.",
        description:
            "When one country treats a person as tax resident: the days " +
            "of presence under its statutory test, how a resident's " +
            "foreign income is taxed (worldwide, territorial, " +
            "remittance or hybrid), any special regime for new " +
            "residents, and whether leaving triggers an exit tax.",
        notes: [
            "Other tests of residence, such as a home or centre of " +
            "interests, are in the qualifier.",
            "The special regime is answered for a US citizen; the " +
            "definition of the field says how.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/tax-residency" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "tax residency rules",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
