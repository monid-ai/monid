import { z } from "zod";

/** `GET /facebook-ad-library/advertisers` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zFacebookAdLibraryAdvertisersQueryParams = z.object({
    query: z.string().min(1).max(200).describe(
        "Name or name fragment of the advertiser to look up.",
    ),
    country: z.string().max(2).regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter ISO country code to search within.",
    ).optional(),
    ad_type: z.enum([
        "ALL",
        "POLITICAL_AND_ISSUE_ADS",
        "CREDIT_ADS",
        "FINANCIAL_PRODUCTS_AND_SERVICES_ADS",
        "EMPLOYMENT_ADS",
        "HOUSING_ADS",
        "UNCATEGORIZED_ADS",
    ]).describe(
        "Ad category to match against: ALL, POLITICAL_AND_ISSUE_ADS, CREDIT_ADS, FINANCIAL_PRODUCTS_AND_SERVICES_ADS, EMPLOYMENT_ADS, HOUSING_ADS or UNCATEGORIZED_ADS.",
    ).optional(),
}).strict();
