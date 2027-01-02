import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCountries } from "../../schema/common.ts";

/** GET /v1/compare/residency — one subject, two to ten countries. Priced per
 *  country. */
export default defineEndpoint({
    meta: {
        displayName: "Compare Residency Routes Between Countries",
        summary: "Compare golden, digital nomad and retirement visas across " +
            "countries.",
        description:
            "Golden visa, digital nomad visa, retirement visa, named " +
            "programmes, years to permanent residence and applying from " +
            "inside the country, side by side for two to ten countries, " +
            "each value with its date and any qualification. It sets " +
            "out facts and does not score or recommend. For chosen " +
            "fields use passportarchitect#v1/compare.",
        notes: [
            "Applying from inside the country is answered for a US " +
            "passport holder.",
            "Name each country once. An unknown or repeated country is " +
            "refused and not charged.",
        ],
    },
    request: { method: "GET", path: "/v1/compare/residency" },
    input: {
        schema: { queryParams: z.object({ countries: zCountries }).strict() },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries compared",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: data.input.queryParams.countries.split(",").length,
            },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data.countries") },
        }),
    },
});
