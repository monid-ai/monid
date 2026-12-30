import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/us-visa-free-stay — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Visa-Free Stay for US Passports",
        summary: "Get how many days a US passport holder can stay without a " +
            "visa.",
        description: "The longest tourist stay for an ordinary US passport " +
            "holder in one country without a visa obtained in advance, " +
            "with any travel authorisation in the qualifier, and " +
            "whether the country is in Schengen or the EU.",
        notes: [
            "US passports only. Schengen days are counted across the " +
            "whole area.",
            "Zero means a visa, paid eVisa or visa on arrival is " +
            "required.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/us-visa-free-stay" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "visa-free stay for US passports",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
