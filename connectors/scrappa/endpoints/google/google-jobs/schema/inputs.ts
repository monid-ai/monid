import { z } from "zod";

/** `GET /google/jobs` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zGoogleJobsQueryParams = z.object({
    q: z.string().min(1).max(500).describe(
        "One of q or next_page_token is required. Search query. Required unless next_page_token is supplied.",
    ).optional(),
    next_page_token: z.string().min(1).describe(
        "One of q or next_page_token is required. Pagination token from a previous response. Must be base64 of a JSON object with fc and fcv fields.",
    ).optional(),
    uule: z.string().min(1).max(500).describe(
        "Encoded location used to localise results. Required when lrad is set.",
    ).optional(),
    lrad: z.enum(["5", "10", "25", "50", "100"]).describe(
        "Search radius in kilometres: 5, 10, 25, 50 or 100. Requires uule.",
    ).optional(),
    uds: z.string().min(1).max(1000).describe("Filters").optional(),
    date_posted: z.enum([
        "today",
        "3days",
        "week",
        "month",
        "1",
        "3",
        "7",
        "14",
    ]).describe(
        "Only return jobs posted within this window: today, 3days, week, month, or a day count (1, 3, 7 or 14).",
    ).optional(),
    job_type: z.enum([
        "full_time",
        "part_time",
        "contract",
        "internship",
        "remote",
    ]).describe("Job type filter").optional(),
    hl: z.string().min(2).max(2).describe(
        "Interface language code (2 letters, e.g. en, de).",
    ).optional(),
    gl: z.string().min(2).max(2).describe(
        "Country code for geographic targeting (2 letters, e.g. de).",
    ).optional(),
    google_domain: z.string().min(1).max(50).describe(
        "Google domain to query (e.g. google.com, google.de).",
    ).optional(),
}).strict();
