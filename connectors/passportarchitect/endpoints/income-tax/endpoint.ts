import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/income-tax — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Personal Income Tax by Country",
        summary: "Get a country's personal income tax: top rate, bands, " +
            "residence rules.",
        description:
            "How one country taxes a resident's income: the top rate, " +
            "the national bands in local currency, whether foreign " +
            "income is taxed (worldwide, territorial, remittance or " +
            "none), the days of presence that make a person tax " +
            "resident, whether there is a special regime for new " +
            "residents, and the employee social security rate. For " +
            "gains, dividends and wealth use " +
            "passportarchitect#v1/countries/{iso2}/investor-tax.",
        notes: [
            "Bands are national. Regional, state, local and solidarity " +
            "taxes are described in the qualifier.",
            "The special regime is answered for a US citizen moving to " +
            "the country.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/income-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "income tax facts",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
