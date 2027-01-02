import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/golden-visa — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Golden Visa Rules by Country",
        summary: "Get whether a country offers residence by investment, and " +
            "the entry price.",
        description: "Whether residence can be obtained by investment in one " +
            "country, with the entry price or condition in the " +
            "qualifier, the named programmes, and the years to " +
            "permanent residence and to citizenship.",
        notes: [
            "For the full terms of a recorded programme use " +
            "passportarchitect#v1/programmes/{programme_id}.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/golden-visa" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "golden visa rules",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
