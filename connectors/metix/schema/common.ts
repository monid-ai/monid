import { z } from "zod";

/**
 * Shared fragments for the Metix AI endpoint schemas. Faithful vendor
 * mirror: optionality only, no `.default()` — the one platform tightening
 * (`size` required on every search) lives at the bindings (design D25).
 *
 * THE VOCABULARY IS NOT MIRRORED, DELIBERATELY. `where` is an opaque
 * object here, exactly as PDL's `zEsQuery` is. Metix publishes the live
 * field list per dataset, with the operators each field takes, at
 * `GET /contract` (`querySpecByEntity.<entity>`), which needs no key, and
 * refuses an unknown name with HTTP 400 `unsupported_query_field` before
 * anything is charged. Pinning that list in a compiled doc would drift the
 * moment the vendor adds a field, and a stale pin rejects valid requests
 * locally instead of letting the vendor answer. What IS stable, and so
 * what the describes carry, is the GRAMMAR: three composers, eight
 * operators, one operator per leaf, and the scopes each dataset declares.
 *
 * DESCRIBE PLACEMENT: a describe hung on the OUTSIDE of `.nullable()`
 * compiles to a property-level `description` beside the `anyOf`; hung on
 * the inside it lands in the string arm, where a reader walking
 * `properties.<name>.description` never sees it. So the nullable fields
 * read `.nullable().describe(...).optional()` while the tightened `size`
 * reads `.describe(...).optional()`, which is what keeps its text through
 * the binding's `.required()`.
 *
 * `size` mirrors as optional, not `.nullable().optional()`. The vendor
 * generates `anyOf: [integer, null]` from an optional Python parameter and
 * treats an explicit null as omitted, but `size` is REQUIRED at every
 * search binding (it is the whole basis of the estimate), so a null can
 * never reach the wire either way. `after` and `_source` are not
 * tightened anywhere and keep the vendor's null arm.
 */

/**
 * The boolean query tree — an opaque object Metix evaluates.
 *
 * `scopes` is the one sentence of grammar that differs per dataset, and
 * `page` the dataset's own teaching page, both readable without a key.
 */
export const whereTree = (scopes: string, page: string) =>
    z.record(z.string(), z.any()).describe(
        'Boolean query tree. Composers: {"all": [...]}, {"any": [...]}, ' +
            '{"not": [...]}. Leaf: {"field": "<name>", "<operator>": ' +
            "<value>}. The eight operators are eq, in, match, gte, gt, lte, " +
            "lt and exists, and a leaf carries exactly ONE of them, so a " +
            "bounded range is an `all` of two leaves rather than gte and lte " +
            `in the same leaf. ${scopes} A field name is the path the record ` +
            "returns that value under. The fields of this dataset, the " +
            "operators each one takes and worked examples are at " +
            `https://mira-api.metix.ai/docs/api/${page}.md, readable without ` +
            "a key; a name outside that list is refused with HTTP 400 before " +
            "anything is charged.",
    );

/** Operating rules every structured search shares, for `meta.notes`. */
export const QUERY_NOTES = [
    "A leaf in the `where` tree carries exactly one operator, so a bounded " +
    "range is an `all` of two leaves. This is a cross-field rule and cannot " +
    "be expressed in the compiled schema.",
    "Free-text fields take `match`. Every other text field is compared " +
    "whole, case included, with `eq` or `in`. A refusal names the operators " +
    "the field takes.",
    "Read `total` before paging: it says whether a filter is narrow enough " +
    "to be worth walking. It is an exact integer below 100000 and the " +
    'string "100000+" at or above it, so code that assumes a number breaks ' +
    "on the banded form.",
    "`next` is present only while more pages remain. A response where it is " +
    "missing or null is the last page.",
];

/** Metix labels the researcher, paper and institution datasets Experimental:
 *  every route carries `maturity: experimental` in `GET /contract`. */
export const EXPERIMENTAL_NOTE =
    "Experimental dataset: the route and the field names are stable, while " +
    "the data behind them and the ranking can still change.";

/** Result order on the research searches. The values are listed, not pinned:
 *  Metix refuses one it does not know before anything is charged, and a pin
 *  would refuse a new one here. */
export const orderBy = (values: string) =>
    z.string().nullable().describe(
        `Order of the results: ${values}. Highest or latest first, missing ` +
            "values last. Defaults to relevance.",
    ).optional();

/** Maximum IDs to return. Tightened to REQUIRED at every search binding. */
export const zSize = z.number().int().min(1).max(10000).describe(
    "Maximum IDs to return, 1 to 10000. The vendor returns 100 when it is " +
        "omitted; this connector requires it, because it is what the " +
        "pre-run cost estimate is computed from.",
).optional();

/** Opaque forward cursor. Passed back verbatim from the previous page. */
export const zAfter = z.string().max(2048).nullable().describe(
    "Resume after a previous page: pass the `next` value from the last " +
        "response verbatim, with every other field unchanged apart from " +
        "size. Pages are not point-in-time consistent with each other, so a " +
        "record indexed between two pages can appear twice, move, or be " +
        "missed.",
).optional();

/** Record field selection on the detail endpoints. The vendor takes it as
 *  `_source` and accepts `source` as an alias, so the strict mirrors name
 *  both. */
export const zSourceSelection = z.union([
    z.array(z.string()),
    z.record(z.string(), z.any()),
    z.boolean(),
]).nullable().describe(
    "Optional field selection by record path. Omit it for the default " +
        "record, which leaves some fields out. A list returns exactly the " +
        "fields it names, those included; naming an object or a list, such " +
        "as experience.company, returns every field under it; false returns " +
        "the ID alone. A path the record does not have is refused.",
).optional();
