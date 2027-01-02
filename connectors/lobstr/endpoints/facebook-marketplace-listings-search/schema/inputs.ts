import { z } from "zod";

/**
 * facebook_marketplace/listings/search 1.1.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/facebook_marketplace/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zFacebookMarketplaceListingsSearchOptions = z.strictObject({
    "search": z.string().min(20).max(4000).describe(
        'The address of a Marketplace page as the browser shows it, from facebook.com, m.facebook.com or web.facebook.com: a category with its filters (facebook.com/marketplace/nyc/vehicles/?minYear=2018&sortBy= creation_time_descend), or a search (facebook.com/marketplace/nyc/search/?query=iphone 15&maxPrice=600). The filters are Facebook\'s, as its page writes them in the address. Every category of Marketplace is read, its rentals included (checked on its 18 on 24/11, signed out and with an account). Home Sales is shown to logged-in visitors only: it needs an `account` (`account_required` without). One listing\'s page is refused, and so is Marketplace\'s home (`invalid_search`). Examples: "https://www.facebook.com/marketplace/nyc/vehicles/?minYear=2018&maxMileage=80000&sortBy=creation_time_descend", "https://www.facebook.com/marketplace/la/search/?query=iphone%2015".',
    ),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of Facebook\'s own words: a price as written ($11,000, 11 000 $US). A title is its seller\'s. Default: "en". Example: "en".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
