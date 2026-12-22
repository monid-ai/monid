import { z } from "zod";

export const zBody = z.strictObject({
    "zpid": z.string().min(4).max(500).describe(
        'Numeric Zillow property ID (zpid) or Zillow listing URL (e.g. "29505949" or "https://www.zillow.com/homedetails/.../29505949_zpid/").',
    ),
    "location": z.string().min(2).max(120).describe(
        'Neighborhood, city/state, or ZIP code (e.g. "Austin, TX") for area rent trends, Airbnb comps and hotel anchor.',
    ),
    "down_payment_pct": z.number().min(0).max(100).optional().describe(
        "Down payment percentage (0-100, default 20) used to compute 30-year mortgage principal and cash-on-cash yield.",
    ),
    "bedrooms": z.number().int().min(0).max(12).describe(
        "Optional minimum bedroom filter for Airbnb comparable stays; defaults to the Zillow property bedroom count.",
    ).optional(),
    "check_in_date": z.string().regex(new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"))
        .describe(
            "Optional YYYY-MM-DD check-in date for Airbnb/Booking nightly rate sampling (defaults to 30 days ahead).",
        ).optional(),
    "check_out_date": z.string().regex(
        new RegExp("^\\d{4}-\\d{2}-\\d{2}$", "u"),
    ).describe(
        "Optional YYYY-MM-DD check-out date after check_in_date (defaults to 3 nights after check-in).",
    ).optional(),
});
