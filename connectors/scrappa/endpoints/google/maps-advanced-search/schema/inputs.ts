import { z } from "zod";

/** `GET /maps/advanced-search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zMapsAdvancedSearchQueryParams = z.object({
    query: z.string().min(1).describe(
        "The search term that will be used by the API.",
    ),
    lon: z.number().describe("Longitude coordinate for the search center.")
        .optional(),
    lat: z.number().describe("Latitude coordinate for the search center.")
        .optional(),
    zoom: z.number().min(3).max(21).describe(
        "The level of detail displayed on the map.",
    ),
    limit: z.number().min(1).describe("Maximum number of results to return.")
        .optional(),
    page: z.number().min(0).describe(
        "Page number for pagination (0-based). Default: 0",
    ).optional(),
    hl: z.string().regex(new RegExp("^[a-zA-Z]{2}(-[a-zA-Z]{2})?$")).describe(
        "Language code for results (en, de, fr, es). Default: en",
    ).optional(),
    gl: z.string().regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Country/region code for geo-filtering (us, de, uk, jp).",
    ).optional(),
    google_domain: z.string().max(100).regex(
        new RegExp("^google\\.(?:[a-z]{2}|com|com\\.[a-z]{2}|co\\.[a-z]{2})$"),
    ).describe(
        "Google domain to use for the search (e.g., google.com, google.de).",
    ).optional(),
    fields: z.string().max(500).regex(new RegExp("^[a-zA-Z0-9_,.\\s]+$"))
        .describe(
            "Comma-separated list of fields to return (e.g., name,rating,review_count).",
        ).optional(),
}).strict();
