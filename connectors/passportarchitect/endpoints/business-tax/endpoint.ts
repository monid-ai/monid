import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/business-tax — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Business Taxes by Country",
        summary: "Get a country's corporate tax, VAT or GST, registration " +
            "threshold and IP box.",
        description:
            "What one country charges a company: the headline corporate " +
            "tax rate, the standard VAT or GST rate, the sales above " +
            "which a foreign seller must register, whether there is a " +
            "patent or innovation box, and the employer social security " +
            "rate.",
        notes: [
            "The corporate rate is national. Local profit taxes, " +
            "surcharges and small-company rates are in the qualifier.",
            "A country with no VAT has a null rate and a `display` that " +
            "says so.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/business-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "business tax facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
