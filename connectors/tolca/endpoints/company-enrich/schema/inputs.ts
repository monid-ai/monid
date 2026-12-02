import { z } from "zod";

/**
 * POST /v1/company-enrich body — mirrors https://tolca.tonbot.ca/openapi.json.
 * Tolca needs `domain` or `name` (it answers 400 when both are missing); the
 * OpenAPI marks neither as required, so the mirror keeps both optional.
 */
export const zCompanyEnrichBody = z.object({
    domain: z.string().min(3).max(300).describe(
        "Company website or domain (e.g. stripe.com).",
    ).optional(),
    name: z.string().min(1).max(200).describe(
        "Company name, used to find the website when no domain is given.",
    ).optional(),
    city: z.string().max(120).describe(
        "Optional city, helps find the right website from a name.",
    ).optional(),
    country: z.string().length(2).describe(
        "Optional ISO 3166 alpha-2 country code.",
    ).optional(),
    lang: z.enum(["en", "fr"]).describe(
        "Language of the profile (default en).",
    ).optional(),
    official_checks: z.boolean().describe(
        "Also screen the company against registries and sanctions lists " +
            "(default true).",
    ).optional(),
});
