import { z } from "zod";

/**
 * realtor/listings/get 1.2.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/realtor/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zRealtorListingsGetOptions = z.strictObject({
    "listing": z.string().min(6).max(300).describe(
        'The listing: its realtor.com property id (`id` in lobstr#realtor/listings/search, 6113301329), or its address on realtor.com (https://www.realtor.com/realestateandhomes-detail/..._M61133-01329; a builder\'s plan: ..._P417000943857). Examples: "6113301329", "https://www.realtor.com/realestateandhomes-detail/335-S-Biscayne-Blvd-Apt-3400_Miami_FL_33131_M61133-01329".',
    ),
});
