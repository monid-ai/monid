import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/digital-nomad-visa — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Digital Nomad Visa by Country",
        summary: "Get whether a country has a remote-work visa, with its " +
            "income test.",
        description:
            "Whether one country has a visa for people working remotely " +
            "for an employer or clients abroad, with the income test " +
            "and length in the qualifier, the named programmes, whether " +
            "an application can be made from inside the country, and " +
            "the days that make a person tax resident.",
        notes: [
            "Applying from inside the country is answered for a US " +
            "passport holder who entered as a visitor.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/digital-nomad-visa" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "digital nomad visa",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
