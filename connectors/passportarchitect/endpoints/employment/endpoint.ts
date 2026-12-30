import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/employment — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Employment Costs by Country",
        summary: "Get a country's minimum wage, paid leave, 13th salary and " +
            "social security rates.",
        description: "What the law asks of an employer in one country: the " +
            "general minimum wage as a gross monthly figure in local " +
            "currency, minimum paid annual leave in working days, " +
            "whether a 13th month salary is required, and the employee " +
            "and employer social security rates. Suited to hiring and " +
            "payroll research.",
        notes: [
            "Amounts are in local currency; `currency` gives the code. " +
            "A null wage has a `display` that says what applies.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/employment" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "employment facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
