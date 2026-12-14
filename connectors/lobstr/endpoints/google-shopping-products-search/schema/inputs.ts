import { z } from "zod";

/**
 * google_shopping/products/search 1.1.2: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/google_shopping/products/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zGoogleShoppingProductsSearchOptions = z.strictObject({
    "query": z.string().min(1).max(500).describe(
        'What you would type in Google\'s search box: "office chair", "running shoes nike". Products are those Google Shopping shows in `country` (default us), its words in `language` (default en). Words Google finds nothing for still list products, as the tab does: its correction\'s ("These are results for"), or popular ones ("Did you mean"). Give `query` or `url`. Examples: "office chair", "running shoes".',
    ).optional(),
    "url": z.string().regex(
        new RegExp("^https://(www\\.)?google\\.[a-z.]{2,7}/search\\?.+$"),
    ).describe(
        'A Google Shopping search as the browser shows it once set up (the Shopping tab, `udm=28`; its filters, sort and price range kept as they are written, `shoprs`, `tbs`). What only marks a visit (`sei`, `ved`, `biw`...) is left out. Its `hl` and `gl` say the language and the country; without them Google picks the country of the IP, the US. Give `query` or `url`. Example: "https://www.google.com/search?q=office+chair&udm=28&hl=en&gl=us".',
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of Google\'s words (badges, delivery, returns), with `query`, as Google\'s `hl`. Default: "en". Example: "en".',
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The country Google lists products and prices for, with `query`, as Google\'s `gl` (ISO 3166-1 alpha-2, lower case): its stores, its currency. Default: "us". Example: "us".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at the first page.",
        ).optional(),
});
