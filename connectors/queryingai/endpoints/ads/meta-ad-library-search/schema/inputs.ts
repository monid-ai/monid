import { z } from "zod";
import { zDateDay } from "../../../../schema/common.ts";

/**
 * querying.ai POST /v1/ads/meta-ad-library/search request body mirror.
 * Requires `query`, `pageId`, or `query` + `pageIds` (`pageId` and `pageIds`
 * are mutually exclusive).
 */
export const zMetaAdLibrarySearchBody = z.strictObject({
    query: z.string().min(1).optional().describe(
        "Keyword query to match in Meta Ad Library ads (required unless pageId is sent; required when pageIds is sent).",
    ),
    pageId: z.string().regex(/^\d{1,20}$/).optional().describe(
        "Single numeric Facebook page ID to list ads for. Mutually exclusive with pageIds.",
    ),
    pageIds: z.array(z.string().regex(/^\d{1,20}$/)).min(1).max(10).optional()
        .describe(
            "1–10 numeric Facebook page IDs to narrow a keyword query (requires query; mutually exclusive with pageId).",
        ),
    country: z.string().regex(/^(?:[A-Za-z]{2}|ALL|all)$/).optional().describe(
        "ISO 3166-1 alpha-2 country code or ALL (default US).",
    ),
    activeStatus: z.enum(["active", "inactive", "all"]).optional().describe(
        "Filter by ad delivery status (default active).",
    ),
    limit: z.number().int().min(1).max(500).optional().describe(
        "Maximum ads to return (1–500; default 30). Billed at 0.5 credits per 30 ads (minimum 0.5 credits).",
    ),
    cursor: z.string().min(1).optional().describe(
        "Pagination nextCursor from the previous search response (must match the original search filters).",
    ),
    searchType: z.enum(["keyword_unordered", "keyword_exact_phrase"]).optional()
        .describe("Keyword matching mode (default keyword_unordered)."),
    adType: z.enum([
        "all",
        "political_and_issue_ads",
        "housing_ads",
        "employment_ads",
        "financial_products_and_services_ads",
    ]).optional().describe("Ad category filter (default all)."),
    mediaType: z.enum([
        "all",
        "image",
        "meme",
        "image_and_meme",
        "video",
        "none",
    ]).optional().describe("Creative media format filter (default all)."),
    publisherPlatforms: z.array(
        z.enum([
            "facebook",
            "instagram",
            "audience_network",
            "messenger",
            "whatsapp",
            "threads",
        ]),
    ).min(1).optional().describe(
        "Filter to specific Meta publisher surfaces.",
    ),
    contentLanguages: z.array(z.string().regex(/^[A-Za-z]{2}$/)).min(1)
        .optional().describe('Two-letter ad language codes (e.g. ["en"]).'),
    startDate: zDateDay.optional().describe(
        "Keep ads shown on or after this date (YYYY-MM-DD).",
    ),
    endDate: zDateDay.optional().describe(
        "Keep ads shown on or before this date (YYYY-MM-DD).",
    ),
    sortBy: z.enum([
        "impressions_high_to_low",
        "most_recent",
        "impressions_low_to_high",
    ]).optional().describe(
        "Result sort order (default impressions_high_to_low).",
    ),
});
