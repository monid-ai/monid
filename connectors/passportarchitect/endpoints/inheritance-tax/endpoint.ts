import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/inheritance-tax — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Inheritance and Wealth Tax by Country",
        summary: "Get whether a country has inheritance, estate or annual " +
            "wealth tax.",
        description: "Whether one country taxes an estate or inheritance on " +
            "death and whether it taxes net wealth each year, with " +
            "rates, thresholds and who is exempt in the qualifier.",
        notes: [
            "Conditional can mean that a spouse and children inherit " +
            "tax-free; the qualifier says.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/inheritance-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "inheritance and wealth tax",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
