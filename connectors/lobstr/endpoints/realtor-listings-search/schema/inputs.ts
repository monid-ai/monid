import { z } from "zod";

/**
 * realtor/listings/search 1.4.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/realtor/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zRealtorListingsSearchOptions = z.strictObject({
    "url": z.string().regex(
        new RegExp(
            "^https://(www\\.)?realtor\\.com/realestateandhomes-search/.+",
        ),
    ).describe(
        'A realtor.com search of homes for sale or sold, exactly as the browser shows it once set up: the place, then its filters as the page writes them in the path (beds-3, price-300000-600000, type-condo, show-recently-sold, sby-6 for newest first), its page the page to start at (pg-2 is the second page). A filter realtor.com does not read is refused, never ignored. realtor.com serves the first 10,000 results of a search (238 pages): narrow it (a price range, a smaller place) for more. Examples: "https://www.realtor.com/realestateandhomes-search/Austin_TX", "https://www.realtor.com/realestateandhomes-search/Miami_FL/type-condo/sby-6".',
    ),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at the URL's page.",
        ).optional(),
});
