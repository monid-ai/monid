import { z } from "zod";

export const zBody = z.strictObject({
    "city_state": z.string().min(3).max(80).describe(
        'Target US city and state for relocation underwriting (e.g. "Raleigh, NC", "Denver, CO").',
    ),
    "state_code": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        'Two-letter US state postal code for AAA metro fuel prices (e.g. "NC", "CO").',
    ),
    "household_income_usd": z.number().min(20000).max(5000000).describe(
        "Optional gross annual household income in USD to compute your true rent-burden % and buy-vs-rent multiple.",
    ).optional(),
    "property_type": z.enum(["houses", "townhouses", "condos"]).describe(
        'Optional Homes.com rental property filter ("houses", "townhouses", or "condos").',
    ).optional(),
    "iqair_state_slug": z.string().min(2).max(60).describe(
        'Optional IQAir state slug (e.g. "north-carolina") to include live air-quality scoring.',
    ).optional(),
    "iqair_city_slug": z.string().min(2).max(60).describe(
        'Optional IQAir city slug (e.g. "raleigh") paired with iqair_state_slug.',
    ).optional(),
});
