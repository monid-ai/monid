import { z } from "zod";

/** `GET /maps/simple-search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zMapsSimpleSearchQueryParams = z.object({
    query: z.string().min(1).describe("The search term that the API will use."),
    hl: z.string().regex(new RegExp("^[a-zA-Z]{2}(-[a-zA-Z]{2})?$")).describe(
        "Language code for results. Default: en",
    ).optional(),
    gl: z.string().regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Country/region code for geo-filtering results.",
    ).optional(),
    google_domain: z.string().max(100).regex(
        new RegExp("^google\\.(?:[a-z]{2}|com|com\\.[a-z]{2}|co\\.[a-z]{2})$"),
    ).describe(
        "Google domain to use for the search (e.g., google.com, google.de).",
    ).optional(),
    limit: z.number().int().min(1).max(200).describe(
        "Maximum number of results to return (1-200).",
    ).optional(),
    page: z.number().int().min(0).describe(
        "Page number for pagination (0-based). Default: 0",
    ).optional(),
    fields: z.string().describe(
        "Comma-separated list of fields to return (e.g., name,rating,review_count).",
    ).optional(),
}).strict();
