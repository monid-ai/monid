import { z } from "zod";

/**
 * airbnb/homes/search 1.2.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/airbnb/homes/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zAirbnbHomesSearchOptions = z.strictObject({
    "search": z.string().min(10).max(8000).describe(
        "The search, as Airbnb writes it: the address of its results page, copied from the browser (https://www.airbnb.com/s/<place>/homes?...), from any of Airbnb's sites (fr.airbnb.com, airbnb.co.uk...). Every parameter of the address is the search (place, dates, guests, filters, the map's corners) and is kept; what marks a visit (session ids, the page's own cursor) is ignored. A search of experiences or services, or a home's page, is refused with what to do (`invalid_search`). Example: \"https://www.airbnb.com/s/Paris--France/homes?place_id=ChIJD7fiBh9u5kcRYJSMaMOCCwQ&checkin=2026-12-10&checkout=2026-12-13&adults=2\".",
    ),
    "page": z.number().int().min(1).max(15).describe(
        "The page to start at, 18 homes a page, up to Airbnb's 15; then follow `next`. Default: 1.",
    ).optional(),
    "currency": z.string().regex(new RegExp("^[A-Za-z]{3}$")).describe(
        'The currency of the prices, ISO 4217 (USD, EUR, GBP...), as Airbnb converts them. Default: "USD". Example: "USD".',
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of Airbnb\'s own words (titles, badges, beds, price lines): en, fr, de, es, pt-BR... A home\'s name is its host\'s, in the language they wrote it. Default: "en". Example: "en".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
