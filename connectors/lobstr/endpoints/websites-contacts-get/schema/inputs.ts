import { z } from "zod";

/**
 * websites/contacts/get 1.1.3: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/websites/contacts/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zWebsitesContactsGetOptions = z.strictObject({
    "website": z.string().min(4).max(300).describe(
        'The site\'s address (https://www.acme.com/), or its domain alone (acme.com, read as https://acme.com/). Examples: "https://www.example-plumber.fr/", "example-dentist.com".',
    ),
    "max_pages": z.number().int().min(1).max(10).describe(
        "The pages read at most: the home page, then those its links name as contact, legal notice (mentions légales, Impressum) or about, in that order. 4 by default. A home page that only frames another address, or refreshes to it (a domain its registrar forwards), is read at that address. Default: 4.",
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The country to read a national phone number in (fr: 06 12 34 56 78 is +33612345678). Left out, a number is given as E.164 only when it says its country (+33, 0033); always as written too. Examples: "fr", "de".',
    ).optional(),
});
