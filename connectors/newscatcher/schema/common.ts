import { z } from "zod";

/**
 * Fragments shared by two or more newscatcher endpoints. Every field mirrors
 * the vendor's published OpenAPI (News API v1.3.14,
 * https://api.newscatcherapi.com/news-api/openapi.json, read 2026-12-04):
 * the same names, enums and bounds, every object strict.
 *
 * The vendor takes each list filter "comma-separated or as an array", but
 * a GET can only carry the array as repeated keys, which it refuses (422).
 * The mirror takes the array form; the provider's `toRequest` joins it to
 * one comma-separated value (`?languages=en,de`).
 */

/** A list of at most 100 values (domains, ISO codes). */
export const zList = z.array(z.string().min(1)).min(1).max(100);

export const zSources = zList.describe(
    "Only these publishers: domains such as `reuters.com` (at most 100).",
);
export const zNotSources = zList.describe(
    "Leave out these publishers: domains (at most 100).",
);
export const zLanguages = zList.describe(
    "Only articles in these languages: ISO 639-1 codes such as `en`, " +
        "`de` (at most 100). `zh` means Chinese.",
);
export const zNotLanguages = zList.describe(
    "Leave out articles in these languages: ISO 639-1 codes (at most 100).",
);
export const zCountries = zList.describe(
    "Only articles from publishers in these countries: ISO 3166-1 alpha-2 " +
        "codes such as `US`, `GB` (at most 100).",
);
export const zNotCountries = zList.describe(
    "Leave out articles from publishers in these countries: ISO 3166-1 " +
        "alpha-2 codes (at most 100).",
);

/** An endpoint that takes no query parameters refuses any: the engine
 *  validates only the locations a doc declares and forwards the rest. */
export const zNoQuery = z.object({}).strict();
