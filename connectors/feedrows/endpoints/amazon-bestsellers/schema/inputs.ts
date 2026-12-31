import { z } from "zod";

/** GET /amazon/bestsellers query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zAmazonBestsellersQueryParams = z.object({
    category: z.string().min(1).max(500).describe(
        "A department as the store's Best Sellers address names it " +
            "(`electronics`, `books`, `toys-and-games`...), a department and " +
            "category number (`electronics/172541`), or a Best Sellers link " +
            "(the link names its store and list). The answer's `subcategories` " +
            "carry the value for each category one level below. Required for " +
            "the first page; later pages need only `cursor`.",
    ).optional(),
    type: z.enum([
        "bestsellers",
        "new-releases",
        "movers-and-shakers",
        "most-wished-for",
        "gift-ideas",
    ]).describe(
        "Which list (default bestsellers). Ignored with a cursor, and for " +
            "a link to another list.",
    ).optional(),
    country: z.enum([
        "US",
        "UK",
        "DE",
        "FR",
        "IT",
        "ES",
        "CA",
        "IN",
        "JP",
        "AU",
        "MX",
        "BR",
        "NL",
        "SE",
        "PL",
        "TR",
        "BE",
        "IE",
        "AE",
        "SA",
        "SG",
        "EG",
    ]).describe(
        "The Amazon store, by country code (default US). Ignored with a " +
            "cursor (a cursor keeps its store) and for a product link (the " +
            "link names its store).",
    ).optional(),
    page: z.number().int().min(1).max(2).describe(
        "1 for ranks 1 to 50 (default), 2 for ranks 51 to 100. Ignored " +
            "with a cursor.",
    ).optional(),
    zip_code: z.string().min(1).max(60).describe(
        "Where the products would be delivered, as in Amazon's own " +
            '"Deliver to" box: prices, stock and delivery are those a shopper ' +
            "there sees. A postcode of the store (`10001`, `SW1A 1AA`, " +
            "`10115`), or a city in AE, SA and EG (`Dubai`). Leave it out for " +
            "a central address in the store's own country, the same one on " +
            "every call; the answer names it as `deliveryLocation`. NL and BE " +
            "let nobody choose a postcode without signing in. Ignored with a " +
            "cursor.",
    ).optional(),
    cursor: z.string().min(1).max(800).describe(
        "`next_cursor` of the previous page. Leave it out for the first " +
            "page. With a cursor, the other parameters are ignored: the cursor " +
            "keeps the first page's.",
    ).optional(),
}).strict();
