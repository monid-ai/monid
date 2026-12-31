import { z } from "zod";

/**
 * Fields that several Linkup endpoints share, from Linkup's OpenAPI
 * (https://api.linkup.so/v1/openapi.json). The compiled JSON Schema is what
 * the engine enforces, so only rules it can express live here. The provider
 * hooks do the rest (provider.ts): `input.toRequest` turns a string flag into
 * a boolean and drops a null, `lifecycle.start` refuses the combinations
 * Linkup refuses.
 */

/**
 * Linkup types its flags `boolean | string` and reads "true" / "false" in
 * any letter case; any other string is a 400. The letters are spelled out
 * because a JSON Schema `pattern` has no `i` flag.
 */
export const zFlag = z.boolean().or(
    z.string().regex(/^([Tt][Rr][Uu][Ee]|[Ff][Aa][Ll][Ss][Ee])$/),
);

/**
 * A JSON Schema, as an object or as its JSON text; null reads as absent. The
 * root must be of type `object` (Linkup's OpenAPI): checked here for the
 * object form, in `lifecycle.start` for the text form.
 */
export const zJsonSchema = z.union([
    z.looseObject({ type: z.literal("object") }),
    z.string(),
    z.null(),
]);

/** A date Linkup types `string | null`, "later than 1970-01-01". */
const zDate = z.iso.date()
    .regex(/^(?!0|1[0-8]|19[0-6]|1970-01-01)/)
    .nullable();

/** `undated` says what a date filter does to a page without a date. */
export const domainAndDateFilters = (undated: string) => ({
    includeDomains: z.array(z.string()).max(100).describe(
        "Search only these domains, at most 100, e.g. ['microsoft.com'].",
    ).optional(),
    excludeDomains: z.array(z.string()).describe(
        "Drop results from these domains, e.g. ['wikipedia.org'].",
    ).optional(),
    fromDate: zDate.describe(
        "Only consider content from this date on (YYYY-MM-DD). It must be " +
            "later than 1970-01-01 and before toDate: the same day is " +
            `rejected. ${undated}`,
    ).optional(),
    toDate: zDate.describe(
        "Only consider content up to this date (YYYY-MM-DD). It must be " +
            "later than 1970-01-01 and after fromDate: the same day is " +
            `rejected. ${undated}`,
    ).optional(),
});

export const STRUCTURED_OUTPUT_SCHEMA_DESCRIPTION =
    "JSON Schema of the answer, as an object or as JSON text; its root " +
    "must be of type 'object'. Required with outputType 'structured'.";
