import { z } from "zod";

/** `GET /trustpilot/company-reviews` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zTrustpilotCompanyReviewsQueryParams = z.object({
    company_domain: z.string().min(3).max(255).regex(
        new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$"),
    ).describe("Company domain such as zalando.de, 3-255 characters"),
    page: z.number().int().min(1).max(999).describe("Page number (1-999)")
        .optional(),
    per_page: z.number().int().min(1).max(100).describe(
        "Reviews per page (1-100). Default 20.",
    ).optional(),
    verified: z.boolean().describe("Filter verified reviews").optional(),
    with_replies: z.boolean().describe("Only reviews with replies").optional(),
    query: z.string().min(1).max(200).describe(
        "Filter reviews by free-text search (1-200 characters). Omit to return all reviews.",
    ).optional(),
    rating: z.string().regex(new RegExp("^[1-5](,[1-5])*$")).describe(
        "Comma-separated ratings (e.g. 4,5)",
    ).optional(),
    sort: z.enum(["relevance", "recency"]).describe(
        'Sort order. Valid values: "relevance" for Trustpilot relevance ranking or "recency" for newest reviews first. No other sort values are accepted.',
    ).optional(),
    locale: z.enum([
        "da-DK",
        "de-AT",
        "de-CH",
        "de-DE",
        "en-AU",
        "en-CA",
        "en-GB",
        "en-IE",
        "en-NZ",
        "en-US",
        "es-ES",
        "fi-FI",
        "fr-BE",
        "nl-BE",
        "fr-FR",
        "it-IT",
        "ja-JP",
        "nb-NO",
        "nl-NL",
        "pl-PL",
        "pt-BR",
        "pt-PT",
        "sv-SE",
    ]).describe("Locale (e.g. en-US, de-DE)").optional(),
    languages: z.string().regex(new RegExp("^(all|[a-z]{2})$")).describe(
        'Review language filter. Defaults to "all". Use "all" to fetch reviews in all languages, or a 2-letter code like en or de. Trustpilot expects language codes here, not locale codes: use de, not de-DE.',
    ).optional(),
    fields: z.string().max(500).describe(
        "Comma-separated fields to include (e.g., reviews,businessUnit.displayName). Use dot notation for nested fields. Omit to get all fields.",
    ).optional(),
    date_posted: z.enum([
        "any",
        "last_12_months",
        "last_6_months",
        "last_3_months",
        "last_30_days",
    ]).describe(
        "Only return reviews from this window: any, last_12_months, last_6_months, last_3_months or last_30_days.",
    ).optional(),
}).strict();
