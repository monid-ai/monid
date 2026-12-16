import { z } from "zod";

/** `GET /google-hotels/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleHotelsSearchQueryParams = z.object({
    q: z.string().min(2).max(200).describe(
        'Location query for hotel search (e.g., "Paris, France", "Near Eiffel Tower")',
    ),
    check_in_date: z.iso.date().describe(
        "Check-in date in YYYY-MM-DD format (must be today or future date)",
    ),
    check_out_date: z.iso.date().describe(
        "Check-out date in YYYY-MM-DD format (must be after check-in date)",
    ),
    adults: z.number().int().min(1).max(10).describe(
        "Number of adult guests (1-10)",
    ).optional(),
    children: z.number().int().min(0).max(6).describe(
        "Number of children (0-6)",
    ).optional(),
    currency: z.string().min(3).max(3).regex(new RegExp("^[a-zA-Z]{3}$"))
        .describe("3-letter currency code for prices (e.g., USD, EUR, GBP)")
        .optional(),
    gl: z.string().min(2).max(2).regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "2-letter country code for localization (e.g., us, gb, de, fr)",
    ).optional(),
    hl: z.string().min(2).max(2).regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "2-letter language code for results (e.g., en, es, fr, de)",
    ).optional(),
    sort_by: z.enum(["3", "8", "13"]).describe(
        "Sort order: 3 (price lowest first), 8 (rating highest first), 13 (most reviewed first)",
    ).optional(),
    min_price: z.number().int().min(0).describe(
        "Minimum price per night filter",
    ).optional(),
    max_price: z.number().int().min(0).describe(
        "Maximum price per night filter (must be greater than min_price)",
    ).optional(),
    hotel_class: z.string().regex(new RegExp("^[2-5](,[2-5])*$")).describe(
        "Filter by hotel star rating as a comma-separated list of 2, 3, 4 or 5 (e.g., 4 or 4,5). Google Hotels applies only the first value.",
    ).optional(),
    free_cancellation: z.boolean().describe(
        "Filter for hotels with free cancellation (true/false)",
    ).optional(),
    "children_ages[]": z.array(z.number().int().min(1).max(17)).describe(
        "Children ages as a numeric array (1-17 years old), for example [5, 8]. Count must match children.",
    ).optional(),
    rating: z.enum(["7", "8", "9"]).describe(
        "Minimum guest rating filter: 7 (3.5+), 8 (4.0+), 9 (4.5+)",
    ).optional(),
    "amenities[]": z.array(z.number().int()).describe(
        "Filter by amenity IDs as a numeric array of SerpAPI IDs. Example: [35, 9] (35 Free Wi-Fi, 9 Free breakfast)",
    ).optional(),
    vacation_rentals: z.boolean().describe(
        "Filter for vacation rental properties only (Airbnb-style properties) instead of hotels",
    ).optional(),
    eco_certified: z.boolean().describe(
        "Filter for eco-certified/sustainable hotels only",
    ).optional(),
    special_offers: z.boolean().describe(
        "Filter for hotels with special offers/deals",
    ).optional(),
    "property_types[]": z.array(z.number().int()).describe(
        "Filter by property type IDs as a numeric array of SerpAPI IDs. Example: [12, 1] (12 Beach hotels, 1 Apartments)",
    ).optional(),
    "brands[]": z.array(z.number().int().min(1)).describe(
        "Filter by brand IDs (use brands[].id from response)",
    ).optional(),
    bedrooms: z.number().int().min(1).max(20).describe(
        "Minimum number of bedrooms (1-20, vacation rentals only)",
    ).optional(),
    bathrooms: z.number().int().min(1).max(20).describe(
        "Minimum number of bathrooms (1-20, vacation rentals only)",
    ).optional(),
    next_page_token: z.string().min(1).describe(
        "Pagination token from previous response",
    ).optional(),
    property_token: z.string().min(1).describe(
        "Property token for a specific hotel (from search results)",
    ).optional(),
}).strict();
