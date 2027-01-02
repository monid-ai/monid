import { z } from "zod";

/** `GET /trustpilot/company-search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zTrustpilotCompanySearchQueryParams = z.object({
    query: z.string().min(1).max(200).describe("Search text, 1-200 characters"),
    page: z.number().int().min(1).max(999).describe("Page number (1-999)")
        .optional(),
    country: z.string().min(2).max(2).regex(new RegExp("^[A-Z]{2}$")).describe(
        "Country code (ISO-2)",
    ).optional(),
    min_rating: z.enum(["any", "3", "4", "4.5"]).describe(
        "Minimum rating (any, 3, 4, 4.5)",
    ).optional(),
    min_review_count: z.enum(["any", "25", "50", "100", "250", "500"]).describe(
        "Minimum reviews (any, 25, 50, 100, 250, 500)",
    ).optional(),
    locale: z.string().min(2).max(5).describe("Locale (e.g. en-US, de-DE)")
        .optional(),
}).strict();
