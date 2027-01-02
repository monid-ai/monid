import { z } from "zod";

/**
 * The filter grammar both DataForB2B searches share (docs "Filters
 * System"): a group `{op, conditions}` whose conditions are either a
 * `{column, type, value, value2?}` leaf or another group, at any depth.
 * Columns stay free strings: each search describes its own column list,
 * and the vendor's 400 names the available ones.
 */
const zColumn = z.string().min(1).describe(
    "Column to filter on (see this endpoint's description for the list).",
);

const zValue = z.unknown().describe(
    "Value to compare against: a string, number or boolean, or a JSON " +
        "array with `in` and `not_in`.",
);

const zOp = z.enum(["and", "or", "not"]).describe(
    "`and`: every condition must match; `or`: at least one must match; " +
        "`not`: excludes the records that match all the conditions.",
);

const CONDITIONS = "Conditions, or nested `{op, conditions}` groups.";

/** POST /search/people: every operator has its negation. */
export const zPeopleCondition = z.object({
    column: zColumn,
    type: z.enum([
        "=",
        "!=",
        ">",
        ">=",
        "<",
        "<=",
        "between",
        "in",
        "not_in",
        "like",
        "not_like",
    ]).describe(
        "`=` exact value (case-insensitive, full phrase in order); `like` " +
            "all the words, in any order; `in` any value of a JSON array; " +
            "`!=`, `not_like` and `not_in` exclude what those match; " +
            "`between` needs `value2`; `>`, `>=`, `<`, `<=` for numbers.",
    ),
    value: zValue,
    value2: z.unknown().optional().describe(
        "Upper bound with `between`; radius in km (1-300) with the " +
            "`*_radius` columns.",
    ),
});

export const zPeopleFilterGroup = z.object({
    op: zOp,
    get conditions() {
        return z.array(z.union([zPeopleCondition, zPeopleFilterGroup])).min(1)
            .describe(CONDITIONS);
    },
});

/** POST /search/companies: `not_in` is the one negated operator, on some
 *  columns; any other exclusion is a `not` group. */
export const zCompanyCondition = z.object({
    column: zColumn,
    type: z.enum([
        "=",
        ">",
        ">=",
        "<",
        "<=",
        "between",
        "in",
        "not_in",
        "like",
    ]).describe(
        "`=` exact value (case-insensitive, full phrase in order); `like` " +
            "all the words, in any order; `in` any value of a JSON array; " +
            "`not_in` none of them (country_iso_code, office_country, " +
            "industry, category, company_type, technology and " +
            "technology_category only; elsewhere use a `not` group); " +
            "`between` needs `value2`; `>`, `>=`, `<`, `<=` for numbers " +
            "and dates.",
    ),
    value: zValue,
    value2: z.unknown().optional().describe(
        "Upper bound, only with `between`.",
    ),
});

export const zCompanyFilterGroup = z.object({
    op: zOp,
    get conditions() {
        return z.array(z.union([zCompanyCondition, zCompanyFilterGroup]))
            .min(1).describe(CONDITIONS);
    },
});

/** Results to skip, on both searches. */
export const zOffset = z.number().int().min(0).describe(
    "Results to skip, for pagination. Vendor default 0.",
);
