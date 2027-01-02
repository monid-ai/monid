import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/crypto-tax — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Crypto Tax by Country",
        summary: "Get whether a country taxes crypto gains, and its capital " +
            "gains rate.",
        description:
            "Whether one country taxes a resident individual's gains on " +
            "crypto held as a private investment, beside its capital " +
            "gains rate and whether it has a wealth tax that can count " +
            "crypto holdings.",
        notes: [
            "Trading on the scale of a business can be taxed as income " +
            "even where private gains are not.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/crypto-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "crypto tax",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
