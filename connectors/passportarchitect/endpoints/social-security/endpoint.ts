import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/social-security — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Social Security Rates by Country",
        summary: "Get employee and employer social security rates in a " +
            "country.",
        description:
            "The social security rates an employee and an employer pay " +
            "in one country, and whether a US totalization agreement " +
            "prevents paying into two systems.",
        notes: [
            "Caps and what the rate includes are in the qualifier.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/social-security" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "social security rates",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
