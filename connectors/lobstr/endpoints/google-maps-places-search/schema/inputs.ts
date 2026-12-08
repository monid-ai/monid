import { z } from "zod";

/**
 * google_maps/places/search 1.4.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/google_maps/places/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zGoogleMapsPlacesSearchOptions = z.strictObject({
    "query": z.string().min(1).max(200).describe(
        'What you would type in Google Maps\' search box: a kind of place ("dentist"), a name, or both with a place ("restaurants in Austin"). Results are ranked for `country` (default us) and written in `language` (default en): set them for a search elsewhere. Examples: "restaurants in Austin", "plumber".',
    ),
    "near": z.strictObject({
        "lat": z.number().min(-90).max(90),
        "lng": z.number().min(-180).max(180),
    }).describe(
        'Optional: the point to search around, as the map would centre on it ("bakery" around a spot). Leave it out when the query names its place ("restaurants in Austin", "Gramercy Tavern, New York"): Google locates it, better than a guessed point. Left out with a query naming no place, Google uses the country.',
    ).optional(),
    "zoom": z.number().int().min(3).max(20).describe(
        "The map's zoom around `near`, from 3 (a continent) to 20 (a street). Google lists places from the whole area the map shows, ranked by relevance, not by distance: at 13 they spread about 4 km around `near`, at 15 about 1 km (a neighbourhood), at 17 a few hundred metres (a street). Used only with `near`. Default: 14.",
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The language of names, categories and hours, as an ISO 639-1 code. Default: "en".',
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The country Google ranks results for, as an ISO 3166-1 alpha-2 code in lower case. Default: "us".',
    ).optional(),
    "page": z.number().int().min(1).max(20).describe(
        "The page to start at; `next` in an answer goes on from it with `cursor`. Google Maps stops listing after 200 to 300 places, depending on the search: the last page is short, a page past the end is empty and free. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at `page`.",
        ).optional(),
});
