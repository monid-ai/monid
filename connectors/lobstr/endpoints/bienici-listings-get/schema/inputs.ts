import { z } from "zod";

/**
 * bienici/listings/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/bienici/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zBieniciListingsGetOptions = z.strictObject({
    "listing": z.string().min(2).max(400).describe(
        'The listing\'s id (apimo-86794775, the `id` of a lobstr#bienici/listings/search record, or a programme\'s lot), or its address as the browser shows it (https://www.bienici.com/annonce/vente/lyon-3e/appartement/3pieces/apimo-86794775). Examples: "apimo-86794775", "https://www.bienici.com/annonce/vente/lyon-3e/appartement/3pieces/apimo-86794775".',
    ),
});
