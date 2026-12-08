import { z } from "zod";

/**
 * seloger/listings/get 1.2.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/seloger/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zSelogerListingsGetOptions = z.strictObject({
    "listing": z.string().min(12).max(400).describe(
        'The listing\'s id (26IBQQJTVUFB, the `id` of a lobstr#seloger/listings/search record), or its address as the browser shows it (https://www.seloger.com/annonce/...), or a former address (https://www.seloger.com/annonces/... /285758851.htm). A listing shown on bellesdemeures.com or selogerneuf.com is on another site. Examples: "26IBQQJTVUFB", "https://www.seloger.com/annonce/achat/ile-de-france/paris-75/paris-75000/26IBQQJTVUFB".',
    ),
});
