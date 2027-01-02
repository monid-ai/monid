import { z } from "zod";

/**
 * facebook_marketplace/listings/get 1.1.3: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/facebook_marketplace/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zFacebookMarketplaceListingsGetOptions = z.strictObject({
    "listing": z.string().min(5).max(2000).describe(
        'The listing: its id (the digits in facebook.com/marketplace/item/<id>), or its page\'s address as the browser shows it, from facebook.com, m.facebook.com or web.facebook.com. A search\'s or a category\'s page is refused with what to do (`invalid_listing`). Examples: "1154690644140004", "https://www.facebook.com/marketplace/item/1154690644140004/".',
    ),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of Facebook\'s own words: a category and its path, a condition, an attribute\'s label, the price as written ($550, 550 $US). A title and a description are the seller\'s, in their language. Default: "en". Example: "en".',
    ).optional(),
});
