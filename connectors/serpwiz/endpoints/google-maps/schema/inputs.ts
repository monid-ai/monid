import { z } from "zod";

/**
 * `GET /v1/google/maps` query params — faithful vendor mirror,
 * optionality only (D25). https://serpwiz.com/docs/google-maps
 *
 * Exactly one of `q`, `place_id` or `url` is required — a cross-field rule
 * the compiled JSON Schema cannot carry, so it lives in the endpoint's
 * `notes` (the vendor rejects violations with a free 400).
 */
const zFlag = z.number().int().min(0).max(1);

export const zGoogleMapsQueryParams = z.object({
    q: z.string().min(1).optional().describe(
        "What to search for. Example: 'dentists in Miami'.",
    ),
    place_id: z.string().min(1).optional().describe(
        "A Google Place ID, to fetch one place. Example: " +
            "ChIJN1t_tDeuEmsRUsoyG83frY4.",
    ),
    url: z.string().min(1).optional().describe(
        "A Google Maps URL (https://www.google.com/maps/...).",
    ),
    num: z.number().int().min(1).max(200).optional().describe(
        "Places to return, 1-200 (vendor default 10). Still 1 query.",
    ),
    gl: z.string().regex(/^[A-Za-z]{2}$/).optional().describe(
        "Country code (vendor default us). Example: us, ca.",
    ),
    hl: z.string().min(2).optional().describe(
        "Language code. Example: en.",
    ),
    location: z.string().min(1).optional().describe(
        "Free-text area to search in. Example: 'Toronto, ON'.",
    ),
    lat: z.number().min(-90).max(90).optional().describe(
        "Search centre latitude, decimal degrees (use with lng).",
    ),
    lng: z.number().min(-180).max(180).optional().describe(
        "Search centre longitude, decimal degrees (use with lat).",
    ),
    zoom: z.number().int().min(1).max(21).optional().describe(
        "Map zoom level, 1-21.",
    ),
    radius_km: z.number().positive().max(100).optional().describe(
        "Search radius around lat/lng, in kilometres (max 100).",
    ),
    bbox: z.string().min(1).optional().describe(
        "Search inside a box: south,west,north,east. Example: " +
            "30.25,-97.76,30.29,-97.72.",
    ),
    polygon: z.string().min(1).optional().describe(
        "Search inside a polygon: lat,lng;lat,lng;lat,lng (3-100 points).",
    ),
    skip_closed: zFlag.optional().describe(
        "1 = leave out places Google marks temporarily or permanently " +
            "closed.",
    ),
    only_matching: zFlag.optional().describe(
        "1 = leave out places whose name and categories don't match the " +
            "search.",
    ),
    fields: z.string().min(1).optional().describe(
        "Comma-separated fields to return (default: all). Example: " +
            "title,phone,website.",
    ),
    popular_times: zFlag.optional().describe(
        "1 = add popularTimesHistogram (hourly busyness per weekday) and " +
            "live busyness when Google shows it. Included in the 1 query.",
    ),
    reviews: zFlag.optional().describe(
        "1 = add reviews[] (text, rating, date, reviewer, owner replies). " +
            "Included in the 1 query.",
    ),
    max_reviews: z.number().int().min(1).max(1000).optional().describe(
        "Reviews per place when reviews=1, 1-1000 (vendor default 10).",
    ),
    reviews_sort: z.enum([
        "most_relevant",
        "newest",
        "highest_rating",
        "lowest_rating",
    ]).optional().describe(
        "Review order when reviews=1 (vendor default most_relevant).",
    ),
    images: zFlag.optional().describe(
        "1 = add images[] (photo URLs, sizes, capture dates). Included in " +
            "the 1 query.",
    ),
    max_images: z.number().int().min(1).max(20).optional().describe(
        "Photos per place when images=1, 1-20.",
    ),
    place_details: zFlag.optional().describe(
        "1 = add reviewsDistribution, reviewsTags, plusCode, descriptions " +
            "and extra attributes. Included in the 1 query.",
    ),
}).strict();
