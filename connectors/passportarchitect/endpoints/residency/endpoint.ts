import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/residency — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Residency Routes by Country",
        summary: "Get a country's golden, digital nomad and retirement visa " +
            "options.",
        description: "The ways to live in one country: whether it offers " +
            "residence by investment (a golden visa), a digital nomad " +
            "or remote-work visa and a retirement visa, the names of " +
            "the main programmes, the years to permanent residence, and " +
            "whether an application can be made from inside the " +
            "country. For the income, fees and terms of one named visa " +
            "use passportarchitect#v1/programmes/{programme_id}.",
        notes: [
            "Applying from inside the country is answered for a US " +
            "passport holder who entered as a visitor.",
            "It does not decide whether a person qualifies.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/residency" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "residency facts",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
