import { z } from "zod";

/** `GET /trustpilot/company-details` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zTrustpilotCompanyDetailsQueryParams = z.object({
    company_domain: z.string().min(3).max(255).regex(
        new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$"),
    ).describe("Company domain such as zalando.de, 3-255 characters"),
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
    ]).describe(
        "Locale for Trustpilot page localization (e.g. en-US, de-DE). Review language defaults to languages=all unless the languages parameter is set.",
    ).optional(),
}).strict();
