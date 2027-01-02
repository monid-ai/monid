import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/property — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Property Rules by Country",
        summary: "Get whether foreigners can buy a home in a country, and " +
            "the taxes on it.",
        description:
            "Whether a foreign national can buy a home in one country " +
            "in their own name, the transfer tax or stamp duty a buyer " +
            "pays, whether there is a recurring property tax, and " +
            "whether investment can lead to residence. No prices, " +
            "mortgages or rental yields.",
        notes: [
            "Foreign ownership is answered for a US citizen who does " +
            "not live in the country.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/property" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "property facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
