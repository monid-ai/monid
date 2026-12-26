import { z } from "zod";

/**
 * `GET /adpulse/search` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zGoogleAdsSearchQueryParams = z.object({
    query: z.string().min(1).describe(
        "Domain, brand name, work email, Google Advertiser ID (AR...), or " +
            "Google Ads Transparency URL (for example 'shopify.com').",
    ),
    region: z.string().min(2).max(16).describe(
        "Country code or regional macro (for example 'US', 'DE', 'EU', 'EEA').",
    ).optional(),
    format: z.enum(["ALL", "TEXT", "IMAGE", "VIDEO"]).describe(
        "Creative format filter. Vendor default: ALL.",
    ).optional(),
    platform: z.string().min(1).describe(
        "Comma-separated ad surfaces: YOUTUBE, SEARCH, SHOPPING, MAPS, PLAY.",
    ).optional(),
    dateRangePreset: z.enum([
        "LAST_7_DAYS",
        "LAST_30_DAYS",
        "LAST_90_DAYS",
        "ANYTIME",
    ]).describe(
        "Date range window preset. Vendor default: LAST_30_DAYS.",
    ).optional(),
    sortBy: z.enum([
        "LAST_ACTIVITY_DATE",
        "IMPRESSIONS",
        "REVENUE",
    ]).describe(
        "Creative sort order. Vendor default: LAST_ACTIVITY_DATE.",
    ).optional(),
    includeDetails: z.boolean().describe(
        "Include creative variations and EU/EEA DSA impression and " +
            "audience disclosures. Vendor default: false.",
    ).optional(),
    includeAdText: z.boolean().describe(
        "Extract structured ad headline, description, and destination click " +
            "URLs. Vendor default: false.",
    ).optional(),
    politicalAds: z.boolean().describe(
        "Query the political and election ads archive. Vendor default: false.",
    ).optional(),
    maxResults: z.number().int().min(1).max(50).describe(
        "Maximum creatives to return, 1-50. Vendor default: 10.",
    ).optional(),
}).strict();
