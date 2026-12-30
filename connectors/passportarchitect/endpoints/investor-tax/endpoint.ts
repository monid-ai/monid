import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/investor-tax — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Investor Taxes by Country",
        summary: "Get a country's tax on capital gains, dividends, crypto, " +
            "wealth and inheritance.",
        description:
            "What one country charges a resident private investor: the " +
            "capital gains rate on listed shares held over a year, the " +
            "dividend rate, whether crypto gains are taxed, wealth tax, " +
            "inheritance or estate tax, and exit tax on leaving. Suited " +
            "to comparing where investment income is taxed lightly.",
        notes: [
            "Top rates that can apply, without a substantial holding. " +
            "Lower rates, allowances and regional taxes are in the " +
            "qualifier.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/investor-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "investor tax facts",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
