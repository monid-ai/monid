import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/dual-citizenship — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Dual Citizenship Rules by Country",
        summary: "Get whether a country lets a new citizen keep their first " +
            "passport.",
        description:
            "Whether a person who becomes a citizen of one country can " +
            "keep the citizenship already held, with the years of " +
            "residence needed and whether a language is required.",
        notes: [
            "Answered for a US citizen. Exemptions for other " +
            "nationalities are in the qualifier.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/dual-citizenship" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "dual citizenship rules",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
