import { z } from "zod";

/**
 * lacentrale/listings/check 2.0.3: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/lacentrale/listings/check),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLacentraleListingsCheckOptions = z.strictObject({
    "listing": z.string().min(7).max(1000).describe(
        'A La Centrale listing reference (E120356577), numeric URL id (69120356577), or public auto/moto/quad/scooter listing URL, as lobstr#lacentrale/listings/get takes it. Required; no default. Tracking query parameters are ignored. Examples: "https://www.lacentrale.fr/auto-occasion-annonce-66104376140.html", "B104376140".',
    ),
});
