import { z } from "zod";

export const zBody = z.strictObject({
    "place_id": z.string().max(180).regex(
        new RegExp(
            "^(?:[A-Za-z0-9_-]{8,180}|0x[\\da-fA-F]{1,16}:0x[\\da-fA-F]{1,16})$",
            "u",
        ),
    ).describe(
        "Exact Google Maps place ID for one branch, e.g. ChIJN1t_tDeuEmsRUsoyG83frY4. Supply place_id or store_name + city.",
    ).optional(),
    "store_name": z.string().min(2).max(120).describe(
        'Storefront or venue name (e.g. "Blue Bottle Coffee") paired with city when Google Maps place_id is unknown.',
    ).optional(),
    "city": z.string().min(2).max(80).describe(
        'City and optional state/country (e.g. "San Francisco, CA") required when using store_name instead of place_id.',
    ).optional(),
    "yelp_place_id": z.string().regex(new RegExp("^[A-Za-z0-9_-]{3,128}$", "u"))
        .describe(
            "Encoded Yelp business ID for the same branch. Supply this or the official website, venue name and visit date for a second source.",
        ).optional(),
    "official_url": z.string().max(500).url().describe(
        "Optional official HTTPS page with JSON-LD hours. Requires business_name and target_date.",
    ).optional(),
    "business_name": z.string().min(1).max(160).describe(
        "Exact venue name on the official page. Required with official_url.",
    ).optional(),
    "branch_id": z.string().min(1).max(120).describe(
        "Optional branchCode or JSON-LD identifier to distinguish branches on official_url.",
    ).optional(),
    "target_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Local visit date in YYYY-MM-DD format. Required with official_url.",
        ).optional(),
    "country_code": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            "Two-letter ISO venue country for the holiday check. Defaults to US.",
        ),
    "subdivision_code": z.string().regex(
        new RegExp("^[A-Z]{2}-[A-Z0-9]{1,3}$", "u"),
    ).describe(
        "Optional matching ISO region such as GB-ENG for a regional holiday calendar.",
    ).optional(),
});
