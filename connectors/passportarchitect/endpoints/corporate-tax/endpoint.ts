import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/corporate-tax — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Corporate Tax by Country",
        summary: "Get a country's corporate tax rate, IP box and dividend " +
            "tax.",
        description:
            "The headline national corporate tax rate of one country, " +
            "whether it has a patent or innovation box, and the " +
            "personal tax rate on dividends paid to a resident " +
            "shareholder.",
        notes: [
            "Local profit taxes, surcharges and small-company rates are " +
            "in the qualifier.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/corporate-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "corporate tax",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
