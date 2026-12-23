import { z } from "zod";

export const zBody = z.strictObject({
    "city_state": z.string().min(3).max(80).describe(
        'Target US city and state for commercial retail site selection (e.g. "Austin, TX").',
    ),
    "state_code": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        'Two-letter US state postal code for Crexi commercial comparables (e.g. "TX").',
    ),
    "retail_category": z.string().min(2).max(60).optional().describe(
        'Business concept or retail category for local competition checks (e.g. "specialty coffee", "pilates studio").',
    ),
    "crexi_listing_url_or_id": z.string().min(4).max(240).describe(
        "Optional Crexi numeric property ID or /properties/<ID> URL for direct commercial subject lookup.",
    ).optional(),
    "annual_rent_usd": z.number().min(6000).max(10000000).describe(
        "Optional quoted annual NNN/base lease cost in USD to test rent-to-income & breakeven load.",
    ).optional(),
    "sqft": z.number().min(100).max(500000).describe(
        "Optional retail space size in square feet to compute $/sqft rent vs local Crexi comps.",
    ).optional(),
    "iqair_state_slug": z.string().min(2).max(60).describe(
        'Optional IQAir state slug (e.g. "texas") for foot-traffic environmental quality check.',
    ).optional(),
    "iqair_city_slug": z.string().min(2).max(60).describe(
        'Optional IQAir city slug (e.g. "austin") paired with iqair_state_slug.',
    ).optional(),
    "google_maps_place_id": z.string().min(4).max(160).describe(
        "Optional Google Maps place ID or URL of a nearby anchor/competitor storefront to audit local review volume and average rating.",
    ).optional(),
});
