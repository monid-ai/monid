import { z } from "zod";

/**
 * yelp/businesses/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/yelp/businesses/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYelpBusinessesGetOptions = z.strictObject({
    "business": z.string().min(1).max(2000).describe(
        'The business: its page on Yelp, from any of its sites (yelp.com/biz/<name>), its alias (the <name>), or Yelp\'s id for it (22 letters and digits, the `id` of lobstr#yelp/businesses/search). For a page or an alias, Yelp is asked its id first, in the same call; an id goes straight to the profile. Examples: "https://www.yelp.com/biz/acme-pizza-brooklyn", "Ab3Kd8Zq1Vx6Mb2Ny9Lr4T".',
    ),
});
