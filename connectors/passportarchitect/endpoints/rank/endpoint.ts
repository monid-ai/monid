import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { RANKABLE } from "../../schema/common.ts";

/** GET /v1/rank/{indicator_id} — countries in order of one numeric field.
 *  Priced per row. */
export default defineEndpoint({
    meta: {
        displayName: "Rank Countries by Indicator",
        summary: "Rank countries by tax rate, years to citizenship, leave " +
            "days and more.",
        description:
            "Countries in order of one numeric fact, highest or lowest " +
            "first, each with its rank, value, date and any " +
            "qualification. Suited to questions such as which countries " +
            "have the lowest corporate tax. It orders one published " +
            "number and is not a score or a recommendation.",
        notes: [
            "Equal values share a rank. Countries with no comparable " +
            "value are named in `meta.not_comparable`, not ranked as " +
            "zero.",
        ],
    },
    request: { method: "GET", path: "/v1/rank/{indicator_id}" },
    input: {
        schema: {
            pathParams: z.object({
                indicator_id: z.enum(RANKABLE).describe(
                    "The numeric field to rank by.",
                ),
            }).strict(),
            queryParams: z.object({
                order: z.enum(["asc", "desc"]).default("desc").describe(
                    "asc for lowest first, desc for highest first.",
                ),
                limit: z.number().int().min(1).max(20).default(10).describe(
                    "Most countries to return and pay for.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries ranked",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});
