import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";

/** GET /v1/screen — countries meeting every condition. Priced per country
 *  returned, so an empty answer costs nothing. */
export default defineEndpoint({
    meta: {
        displayName: "Find Countries by Criteria",
        summary: "Find countries that meet your tax, visa and citizenship " +
            "conditions.",
        description: "Countries that meet every condition given, such as an " +
            "income tax rate of 20% or less and dual citizenship " +
            "allowed. Each row carries the values that were tested, " +
            "with their dates and qualifications. It filters facts and " +
            "does not rank or recommend. Field ids and types are free " +
            "at passportarchitect#v1/matrix/schema.",
        notes: [
            "Up to ten rows, in the dataset's order. `meta.matched` " +
            "says how many countries matched; add a condition to narrow " +
            "a longer list.",
            "A country is left out, and named in `meta.not_verified` or " +
            "`meta.not_comparable`, when a value is not verified or has " +
            "nothing to compare.",
            "Numbers take = != < <= > >=. Yes or no fields take = and " +
            "!=. Lists take ~ (contains).",
            "Money fields are in each country's own currency, so one " +
            "threshold does not compare across countries.",
        ],
    },
    request: { method: "GET", path: "/v1/screen" },
    input: {
        schema: {
            queryParams: z.object({
                where: z.string().min(3).max(400).regex(
                    /^[a-z0-9_]+\s*(?:<=|>=|!=|=|<|>|~)[^;]+(?:;\s*[a-z0-9_]+\s*(?:<=|>=|!=|=|<|>|~)[^;]+){0,4}$/,
                )
                    .describe(
                        "One to five conditions separated by semicolons, all of which must hold, such as " +
                            "income_tax_top_pct<=20;dual_citizenship=Yes.",
                    ),
                limit: z.number().int().min(1).max(10).default(10).describe(
                    "Most countries to return and pay for.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: "RESULT",
            label: "countries found",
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
