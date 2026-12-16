import { z } from "zod";

/**
 * `GET /search?engine=bing` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/bing (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "The search query.",
    ),
    device: z.enum(["mobile", "desktop"]).optional().describe(
        "Desktop by default.",
    ),
    location: z.string().optional().describe(
        'City-level origin of the search, e.g. "Austin,Texas,United States"; the most popular match for the name is used.',
    ),
    lat: z.number().optional().describe(
        "Latitude for location-based results.",
    ),
    lon: z.number().optional().describe(
        "Longitude for location-based results.",
    ),
    market_code: z.string().optional().describe(
        "Market code for localized results. Format: language-country (e.g., en-US).",
    ),
    country_code: z.string().optional().describe(
        "ISO 3166-1 alpha-2 country code.",
    ),
    language: z.string().optional().describe(
        "Language code for search results.",
    ),
    safe_search: z.enum(["off", "moderate", "strict"]).optional().describe(
        "Safe search filter level.",
    ),
    time_period: z.enum(["last_day", "last_week", "last_month", "last_year"])
        .optional().describe(
            "Restricts results by date.",
        ),
    time_period_min: z.string().optional().describe(
        "Start of a custom time period, in MM/DD/YYYY or YYYY-MM-DD format. Cannot be combined with filters.",
    ),
    time_period_max: z.string().optional().describe(
        "End of a custom time period, in MM/DD/YYYY or YYYY-MM-DD format. Cannot be combined with filters.",
    ),
    filters: z.string().optional().describe(
        "Additional search filters. Cannot be combined with the time_period parameters.",
    ),
    page: z.number().int().optional().describe(
        "1-based page of results.",
    ),
    next_page_token: z.string().optional().describe(
        "The `pagination.next_page_token` of the previous answer, to get the next page.",
    ),
    num: z.number().int().optional().describe(
        "Results per page.",
    ),
}).strict();
