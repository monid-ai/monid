import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountry, zFields } from "../../schema/common.ts";

/** GET /v1/matrix/countries/{iso2} — named fields of one country. */
export default defineEndpoint({
    meta: {
        displayName: "Get Country Facts",
        summary: "Get up to five dated tax, residency, citizenship or " +
            "mobility facts for one country.",
        description:
            "One country and one to five named fields of 54: tax rates, " +
            "tax-residence rules, wealth and inheritance tax, US tax " +
            "treaty, years to citizenship and permanent residence, dual " +
            "citizenship, investment, remote-work and retirement routes, " +
            "visa-free days for US passport holders, EU and Schengen " +
            "membership, employment, property and everyday facts. Each verified value comes with its verification " +
            "date, its unit where it has one, and any qualification. For the same fields side by " +
            "side use passportarchitect#v1/compare; for the terms of one " +
            "named visa use " +
            "passportarchitect#v1/programmes/{programme_id}.",
        notes: [
            "`fields` is required. For a whole subject use a topic " +
            "endpoint, and for every field " +
            "passportarchitect#v1/countries/{iso2}/profile.",
            "An unknown country answers 404 and is not charged. 66 " +
            "countries and territories are covered.",
        ],
    },
    request: { method: "GET", path: "/v1/matrix/countries/{iso2}" },
    input: {
        schema: {
            pathParams: z.object({ iso2: zCountry }).strict(),
            queryParams: z.object({ fields: zFields }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "country lookup",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
