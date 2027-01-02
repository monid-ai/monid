import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/retirement-visa — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Retirement Visa by Country",
        summary: "Get whether a country lets you live there on a pension or " +
            "passive income.",
        description: "Whether a person living on a pension or other passive " +
            "income can obtain residence in one country, with the " +
            "income test in the qualifier where available, the named " +
            "programmes and the years to permanent residence.",
        notes: [
            "Conditional means there is no dedicated route but a " +
            "general permit can be used.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/retirement-visa" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "retirement visa",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
