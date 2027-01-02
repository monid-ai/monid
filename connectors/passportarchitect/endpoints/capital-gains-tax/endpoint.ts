import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zNoQuery } from "../../schema/common.ts";

/** GET /v1/countries/{iso2}/capital-gains-tax — one question about one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Capital Gains Tax by Country",
        summary: "Get a country's capital gains tax rate, crypto treatment " +
            "and exit tax.",
        description:
            "The top rate one country charges a resident individual on " +
            "listed shares held over a year, with whether crypto gains " +
            "are taxed and whether leaving taxes gains not yet " +
            "realised.",
        notes: [
            "Property gains, holding periods and lower rates are in the " +
            "qualifier.",
        ],
    },
    request: { method: "GET", path: "/v1/countries/{iso2}/capital-gains-tax" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "capital gains tax",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
