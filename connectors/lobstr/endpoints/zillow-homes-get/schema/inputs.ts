import { z } from "zod";

/**
 * zillow/homes/get 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/zillow/homes/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zZillowHomesGetOptions = z.strictObject({
    "home": z.string().describe(
        'The home: its zpid (58299358, the `id` of lobstr#zillow/homes/search) or its page on Zillow (https://www.zillow.com/homedetails/4306-Walhill-Ln-Austin-TX-78759/58299358_zpid/). Examples: "58299358", "https://www.zillow.com/homedetails/4306-Walhill-Ln-Austin-TX-78759/58299358_zpid/".',
    ),
});
