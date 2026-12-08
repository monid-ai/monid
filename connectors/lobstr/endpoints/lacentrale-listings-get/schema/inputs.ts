import { z } from "zod";

/**
 * lacentrale/listings/get 1.2.2: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/lacentrale/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLacentraleListingsGetOptions = z.strictObject({
    "listing": z.string().min(7).max(1000).describe(
        'A La Centrale listing reference (E120356577), numeric URL id (69120356577), or public auto/moto/quad/scooter listing URL. Required; no default. References and numeric ids are resolved across vehicle families; the returned URL uses the actual vehicle family. Tracking query parameters are ignored. Examples: "E120356577", "69120356577".',
    ),
});
