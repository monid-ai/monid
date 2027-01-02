import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/profile — every field of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Full Country Profile",
        summary: "Get all 54 dated tax, visa, citizenship and living facts " +
            "for one country.",
        description:
            "Everything the dataset holds on one country in one answer: " +
            "personal, investor and business taxes, employment costs, " +
            "property rules, residency routes, citizenship, US " +
            "treaties, pet import and everyday facts, each verified " +
            "value with its date and any qualification. Suited to a " +
            "relocation brief or a country report. For one subject use " +
            "a topic endpoint such as " +
            "passportarchitect#v1/countries/{iso2}/income-tax, which " +
            "costs less.",
        notes: [
            "Some facts are answered for US citizens; the provider " +
            "notes and the field definitions say which.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/profile" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "full country profile",
            consumes: { credit: "default", amount: 12 },
        },
    },
});
