import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/pets — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Pet Import Rules by Country",
        summary: "Get whether a dog or cat needs a rabies titre test or " +
            "quarantine to enter.",
        description: "Whether a pet dog or cat travelling from the mainland " +
            "United States needs a rabies antibody (titre) test to " +
            "enter one country, and the days of quarantine if any, with " +
            "the timing in the qualifier.",
        notes: [
            "For pets arriving from the mainland United States under " +
            "the standard rules. Other origins can differ, and so can " +
            "breed bans, which are not covered.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/pets" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "pets facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
