import { z } from "zod";

/**
 * leboncoin/listings/search 2.1.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/leboncoin/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLeboncoinListingsSearchOptions = z.strictObject({
    "url": z.string().regex(
        new RegExp("^https://www\\.leboncoin\\.fr/recherche/?(\\?.*)?$"),
    ).describe(
        'A leboncoin.fr search, exactly as the browser shows it once the search is set up (category, place, filters, keywords, sort), its `page` the page to start at (page=2 is the second page). Sort by date, newest first, with sort=time&order=desc ("Plus récentes"). Every filter of the site is read; a parameter leboncoin does not filter on is refused, never ignored. Examples: "https://www.leboncoin.fr/recherche?category=9&locations=Lyon__45.76_4.83_7308_5000__d69&real_estate_type=2&sort=time&order=desc", "https://www.leboncoin.fr/recherche?category=2&price=min-3000&regdate=2016-max".',
    ),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at the URL's page. It goes on where the previous page ended, as leboncoin's own next page does: a page reached by its URL alone is read as a link to it shows it, and leboncoin may skip the listings that the featured copies of the page before pushed down.",
        ).optional(),
});
