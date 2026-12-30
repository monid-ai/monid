import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/essentials — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Country Essentials",
        summary: "Get a country's currency, languages, time zones, dialling " +
            "code and more.",
        description:
            "Everyday facts on one country: capital, currency and any " +
            "peg, official languages, time zones, dialling code, " +
            "driving side, emergency number, projected 2026 population, " +
            "land area, EU and Schengen membership, and same-sex " +
            "marriage law.",
        notes: [
            "`capital_and_second_city` also names a second city chosen " +
            "by the vendor for relocation. That is an editorial choice, " +
            "not a ranking by size.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/essentials" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "essentials facts",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
