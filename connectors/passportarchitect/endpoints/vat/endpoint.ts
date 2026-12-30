import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/vat — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get VAT or GST by Country",
        summary: "Get a country's standard VAT or GST rate and foreign " +
            "seller threshold.",
        description:
            "The standard VAT, GST or sales tax rate of one country and " +
            "the sales above which a foreign seller must register, with " +
            "the local currency code.",
        notes: [
            "A country with no VAT has a null rate and a `display` that " +
            "says so. Reduced rates are not covered.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/vat" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "VAT or GST",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
