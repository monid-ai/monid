import { z } from "zod";

/**
 * leboncoin/listings/get 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/leboncoin/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLeboncoinListingsGetOptions = z.strictObject({
    "listing": z.string().regex(
        new RegExp("^([0-9]+|https://www\\.leboncoin\\.fr/ad/[a-z_]+/[0-9]+)$"),
    ).describe(
        'The listing\'s id, or its URL as it appears in the browser. Examples: "3000000001", "https://www.leboncoin.fr/ad/ventes_immobilieres/3000000001".',
    ),
});
