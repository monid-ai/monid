import { z } from "zod";

/**
 * zillow/homes/search 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/zillow/homes/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zZillowHomesSearchOptions = z.strictObject({
    "location": z.string().min(2).describe(
        'Where to search, as Zillow\'s search box takes it: a city with its state ("Austin, TX"), a ZIP code ("78704"), a neighborhood ("Hyde Park, Austin, TX"), a county ("Travis County, TX") or a state. Zillow\'s first suggestion for it is the place searched; an address is not a place (`place_not_found`). Examples: "Austin, TX", "78704".',
    ),
    "status": z.enum(["for_sale", "sold"]).describe(
        "Homes for sale, or recently sold (Zillow's Sold: the last months' sales, their price when the state discloses it). Default: \"for_sale\".",
    ).optional(),
    "price_min": z.number().int().min(0).describe(
        "The lowest price, in USD (a sold home's last asking or sale price, as Zillow filters it). Example: 400000.",
    ).optional(),
    "price_max": z.number().int().min(0).describe(
        "The highest price, in USD. Example: 700000.",
    ).optional(),
    "beds_min": z.number().int().min(0).max(6).describe(
        "At least this many bedrooms (Zillow's 1+ to 5+). Example: 3.",
    ).optional(),
    "beds_max": z.number().int().min(0).max(6).describe(
        "At most this many bedrooms. With `beds_min` the same, exactly that many (Zillow's exact match). Example: 3.",
    ).optional(),
    "baths_min": z.number().min(0).max(6).describe(
        "At least this many bathrooms (Zillow's 1+, 1.5+, 2+, 3+, 4+). Example: 2.",
    ).optional(),
    "home_types": z.array(
        z.enum([
            "houses",
            "townhomes",
            "multi_family",
            "condos",
            "lots_land",
            "apartments",
            "manufactured",
        ]),
    ).describe(
        'Only these kinds of homes, as Zillow\'s Property type menu names them; every kind when not set. Each home\'s `home_type` names its kind as Zillow\'s data does: houses single_family, townhomes townhouse, condos condo, multi_family multi_family, lots_land lot, apartments apartment, manufactured manufactured. Example: ["houses","townhomes"].',
    ).optional(),
    "sort": z.enum([
        "relevance",
        "newest",
        "price_high",
        "price_low",
        "beds",
        "baths",
        "size",
    ]).describe(
        "The list's order, as Zillow's Sort menu: its own (Homes for You), the newest listings first, the dearest or the cheapest first, the most bedrooms, bathrooms or square feet first. Default: \"relevance\".",
    ).optional(),
    "page": z.number().int().min(1).max(20).describe(
        "The page to start at, 41 homes a page; `next` goes on from it with `cursor`. Zillow shows 20 pages of a search. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at `page`.",
        ).optional(),
});
