import { z } from "zod";

/**
 * Fragments shared by two or more channel3 endpoints. Every field mirrors
 * the vendor's published OpenAPI (https://channel3.ai/docs/openapi/openapi.json,
 * read 2026-11-26): the same names, enums, bounds and nullability, every
 * object strict. Defaults are DOCUMENTED in each describe and never
 * authored: no field selects a price, so the vendor's server-side default
 * stands.
 *
 * Left out of the mirror on purpose, so the strict objects refuse them
 * before the wire:
 * - `config.collection_id`: saved collections are per-key state on the one
 *   shared vendor account, readable and writable by every caller.
 * - `config.offer_refresh_timeout_ms`: restricted upstream (403 without the
 *   entitlement) and it adds up to ten seconds to a call.
 * - `country` on the brand and website reads: it only scopes
 *   `best_commission_rate`, which the provider strips from every output.
 */

export const zLanguageCode = z.enum([
    "en",
    "de",
    "fr",
    "it",
    "es",
    "nl",
    "sv",
    "fi",
    "pt",
    "cs",
    "el",
    "ro",
    "pl",
]);

export const zCountryCode = z.enum([
    "US",
    "GB",
    "EU",
    "AU",
    "CA",
    "IE",
    "DE",
    "AT",
    "FR",
    "BE",
    "IT",
    "ES",
    "NL",
    "SE",
    "FI",
    "PT",
    "CZ",
    "GR",
    "RO",
    "CH",
    "PL",
]);

export const zCurrencyCode = z.enum([
    "USD",
    "CAD",
    "AUD",
    "GBP",
    "EUR",
    "SEK",
    "CZK",
    "RON",
    "CHF",
    "PLN",
]);

export const zLengthUnit = z.enum(["mm", "cm", "m", "in", "ft"]);
export const zWeightUnit = z.enum(["mg", "g", "kg", "oz", "lb"]);

/** The vendor's twelve measurement-unit enums, flattened into one: a
 *  numeric attribute's range is expressed in whichever of them its
 *  category detail lists under `attributes[].units`. */
const zMeasurementUnit = z.enum([
    ...zLengthUnit.options,
    "ml",
    "l",
    "fl oz",
    "qt",
    "gal",
    "cu ft",
    ...zWeightUnit.options,
    "count",
    "°F",
    "°C",
    "K",
    "W",
    "kW",
    "lm",
    "min",
    "h",
    "day",
    "year",
    "Mbps",
    "Gbps",
    "MB/s",
    "GB/s",
    "Hz",
    "kHz",
    "MHz",
    "GHz",
    "fps",
    "°",
    "dB",
]);

/** A brand id, category slug or website id inside a filter list. */
const zFilterValue = z.string().min(1);

/** A list of filter values. The browse endpoint narrows the three scope
 *  lists to non-empty in its own binding. */
export const zFilterList = z.array(zFilterValue);

/** An opaque vendor identifier in a URL path segment (the engine
 *  percent-encodes it). Whitespace is refused, and so are the dot segments
 *  `.` and `..`, which `encodeURIComponent` leaves as they are and URL
 *  parsing would collapse onto another vendor path. */
export const zPathId = z.string().regex(/^(?!\.{1,2}$)\S+$/);

/** A public http(s) image URL whose host is a domain name: rules out
 *  `data:` URLs, raw base64, `file:` and other schemes, IP hosts and
 *  `localhost`. The vendor fetches the image itself. */
export const zImageUrlValue = z.string().regex(
    /^https?:\/\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}(?::\d{1,5})?(?:[/?#]\S*)?$/,
);

export const IMAGE_URL_DESCRIPTION =
    "Publicly accessible http(s) URL of a product image, on a domain name. " +
    "Base64 images and data: URLs are not accepted. The vendor fetches the " +
    "image itself, with a 5-second timeout.";

/** A next-page token, as the previous page returned it. */
export const zPageTokenValue = z.string().min(1);

/** Products per page on the four product-page endpoints. */
export const zProductPageLimit = z.number().int().min(1).max(30)
    .nullable().describe("Products per page, 1-30. Vendor default: 20.")
    .optional();

const zLengthRange = z.object({
    min: z.number().nullable().describe("Minimum, in `unit`. Inclusive.")
        .optional(),
    max: z.number().nullable().describe("Maximum, in `unit`. Inclusive.")
        .optional(),
    unit: zLengthUnit.describe("Unit of `min` and `max`."),
}).strict();

const zWeightRange = z.object({
    min: z.number().nullable().describe("Minimum, in `unit`. Inclusive.")
        .optional(),
    max: z.number().nullable().describe("Maximum, in `unit`. Inclusive.")
        .optional(),
    unit: zWeightUnit.describe("Unit of `min` and `max`."),
}).strict();

const zNumericAttributeRange = z.object({
    min: z.number().nullable().describe("Minimum, in `unit`. Inclusive.")
        .optional(),
    max: z.number().nullable().describe("Maximum, in `unit`. Inclusive.")
        .optional(),
    unit: zMeasurementUnit.nullable().describe(
        "Unit of `min` and `max`: one of the attribute's `units` in category " +
            "detail. Omit for a unitless attribute.",
    ).optional(),
}).strict();

export const BRAND_IDS_DESCRIPTION =
    "Only products from these brands, by brand id (`brands[].id` from " +
    "channel3#v1/brands/search or from earlier results), not by name.";
export const CATEGORY_IDS_DESCRIPTION =
    "Only products in these categories, by category slug (from " +
    "channel3#v1/categories/search). An unknown slug is a vendor 422.";
export const WEBSITE_IDS_DESCRIPTION =
    "Only products sold by these retailers: website ids (from " +
    'channel3#v1/websites/search) or domains such as "nike.com".';

/** The vendor's SearchFilters: every product-page endpoint takes it. */
export const zSearchFilters = z.object({
    brand_ids: zFilterList.nullable().describe(BRAND_IDS_DESCRIPTION)
        .optional(),
    exclude_brand_ids: zFilterList.nullable().describe(
        "Exclude products from these brands, by brand id.",
    ).optional(),
    website_ids: zFilterList.nullable().describe(WEBSITE_IDS_DESCRIPTION)
        .optional(),
    exclude_website_ids: zFilterList.nullable().describe(
        "Exclude these retailers: website ids or domains.",
    ).optional(),
    category_ids: zFilterList.nullable().describe(CATEGORY_IDS_DESCRIPTION)
        .optional(),
    exclude_category_ids: zFilterList.nullable().describe(
        "Exclude these categories and their descendants, by category slug.",
    ).optional(),
    gender: z.enum(["male", "female"]).nullable().describe(
        "Only products for this gender.",
    ).optional(),
    age: z.array(z.enum(["newborn", "infant", "toddler", "kids", "adult"]))
        .nullable().describe(
            "Age groups to match. Age-agnostic products count as adult.",
        ).optional(),
    conditions: z.array(z.enum(["new", "used"])).min(1).describe(
        "Offer conditions to match (OR). Vendor default: ['new'], which also " +
            "matches offers whose condition is unknown.",
    ).optional(),
    availability: z.array(z.enum(["InStock", "OutOfStock"])).min(1)
        .describe(
            "Offer availability to match (OR). Vendor default: ['InStock']; an " +
                "offer with no availability data counts as InStock.",
        ).optional(),
    price: z.object({
        min_price: z.number().nullable().describe(
            "Minimum offer price, inclusive.",
        ).optional(),
        max_price: z.number().nullable().describe(
            "Maximum offer price, inclusive.",
        ).optional(),
    }).strict().nullable().describe(
        "Offer price range in the request currency, in units such as dollars " +
            "(not cents).",
    ).optional(),
    sale: z.enum(["on_sale"]).nullable().describe(
        "'on_sale' keeps only products with at least one discounted offer.",
    ).optional(),
    colors: z.object({
        palette: z.array(
            z.object({
                hex: z.string().describe("sRGB hex, e.g. '#a1b2c3'."),
                percentage: z.number().nullable().describe(
                    "Share of the color in the product, where 1.0 is 100%.",
                ).optional(),
            }).strict(),
        ).describe("Colors every match must contain (AND)."),
        match: z.enum(["strict", "standard", "loose"]).describe(
            "How closely colors must match. Vendor default: standard.",
        ).optional(),
    }).strict().nullable().describe("Color filter (beta at the vendor).")
        .optional(),
    attributes: z.record(z.string().min(1), z.array(z.string())).nullable()
        .describe(
            "Attribute handle to allowed values (OR within a key, AND across " +
                'keys), e.g. {"material": ["leather"]}. Handles come from ' +
                "`structured_attributes` in results or from category detail.",
        ).optional(),
    dimensions: z.object({
        length: zLengthRange.nullable().describe("Length range.").optional(),
        width: zLengthRange.nullable().describe("Width range.").optional(),
        height: zLengthRange.nullable().describe("Height range.").optional(),
        weight: zWeightRange.nullable().describe("Weight range.").optional(),
    }).strict().nullable().describe(
        "Physical-dimension ranges; a matching offer satisfies every range.",
    ).optional(),
    numeric_attributes: z.record(z.string().min(1), zNumericAttributeRange)
        .nullable().describe(
            "Numeric attribute handle (a category detail attribute of type " +
                "'numeric') to an inclusive range, e.g. " +
                '{"screen-size": {"min": 13, "max": 16, "unit": "in"}}. Only ' +
                "products with an offer inside every range match, and only " +
                "those offers are returned.",
        ).optional(),
    requires_sticker: z.boolean().describe(
        "true keeps only products that have a sticker image (a non-null " +
            "`sticker_url`). Vendor default: false.",
    ).optional(),
}).strict();

const zLocaleShape = {
    language: zLanguageCode.nullable().describe("ISO 639-1 language code.")
        .optional(),
    country: zCountryCode.nullable().describe(
        "ISO 3166-1 alpha-2 country code, plus the pan-region EU.",
    ).optional(),
    currency: zCurrencyCode.nullable().describe(
        "ISO 4217 currency for returned offer prices. It does not change " +
            "what the call costs.",
    ).optional(),
    length_unit: zLengthUnit.nullable().describe(
        "Unit for returned length dimensions; the merchant's own when unset.",
    ).optional(),
    weight_unit: zWeightUnit.nullable().describe(
        "Unit for returned weight; the merchant's own when unset.",
    ).optional(),
};

/** The vendor's BaseConfig: locale and units, no search mode. */
export const zBaseConfig = z.object(zLocaleShape).strict();

/** The vendor's SearchConfig: BaseConfig plus the search mode. */
export const zSearchConfig = z.object({
    ...zLocaleShape,
    mode: z.enum(["default", "keyword", "agentic"]).describe(
        "default (vendor default): lexical plus semantic. keyword: lexical " +
            "only, lowest latency. agentic: an LLM plans several structured " +
            "sub-searches for a complex request, at higher latency.",
    ).optional(),
}).strict();

/** Notes shared by the six endpoints whose output carries buy links. */
export const OFFER_NOTES = [
    "Every successful output carries a top-level `disclosure` sentence from " +
    "the vendor; show it next to the buy links wherever they are presented.",
    "Product ids are stable; offers, prices, availability and buy links " +
    "change. A run's output is a snapshot of when it ran: re-run for " +
    "current offers.",
    "Offer prices are retailer prices in the returned currency; they are " +
    "not what this call costs.",
];

/** A body endpoint, or a path-only GET, takes no query parameters. Declared
 *  so a stray parameter is INVALID_INPUT: the engine validates only the
 *  input locations a doc declares and forwards the rest. */
export const zNoQuery = z.object({}).strict();

/** The free-text query of the three vocabulary searches. */
export const zVocabularyQuery = z.string().min(1).max(200);

/** Result count of the three vocabulary searches. */
export const zVocabularySearchLimit = z.number().int().min(1).max(20)
    .describe("Results to return, 1-20. Vendor default: 5.").optional();

/** Category scope of the brand and website search and list. */
export const zCategoryScope = z.array(z.string().min(1)).nullable().describe(
    "Only those selling in these categories, by category slug (from " +
        "channel3#v1/categories/search). An unknown slug is refused by the " +
        "vendor.",
).optional();

/** Cursor paging of the brand and website lists. */
export const zCursorListQuery = z.object({
    limit: z.number().int().min(1).max(100).describe(
        "Items per page, 1-100. Vendor default: 20.",
    ).optional(),
    cursor: z.string().min(1).nullable().describe(
        "`next_cursor` from the previous page; omit for the first page.",
    ).optional(),
    category_ids: zCategoryScope,
}).strict();
