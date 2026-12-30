import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/us-citizens — one topic of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Facts for US Citizens by Country",
        summary: "Get visa-free days, tax treaty, totalization and FATCA " +
            "status for US citizens.",
        description: "What a US citizen needs to know about one country: " +
            "visa-free days on a US passport, whether a US income tax " +
            "treaty and a social security totalization agreement are in " +
            "force, the FATCA agreement, whether banks exchange account " +
            "information under the CRS, and whether a US driving " +
            "licence can be exchanged.",
        notes: [
            "For US citizens and US passport holders only. The answers " +
            "do not carry over to other nationalities.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/us-citizens" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "US citizens facts",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
