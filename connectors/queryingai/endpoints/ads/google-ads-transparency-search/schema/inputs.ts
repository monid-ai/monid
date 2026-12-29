import { z } from "zod";
import { zDateDay } from "../../../../schema/common.ts";

/**
 * querying.ai POST /v1/ads/google-ads-transparency/search request body mirror.
 * Requires `advertiserId`, `advertiserIds` (1–10) or `domain` (`advertiserId`/
 * `advertiserIds` and `domain` are mutually exclusive).
 */
export const zGoogleAdsTransparencySearchBody = z.strictObject({
    advertiserId: z.string().regex(/^AR\d{20}$/).optional().describe(
        "Google Ads Transparency advertiser ID (AR followed by 20 digits). Mutually exclusive with advertiserIds and domain.",
    ),
    advertiserIds: z.array(z.string().regex(/^AR\d{20}$/)).min(1).max(10)
        .optional().describe(
            "1–10 Google Ads Transparency advertiser IDs. Mutually exclusive with advertiserId and domain.",
        ),
    domain: z.string().min(1).max(253).optional().describe(
        "Bare landing domain such as nike.com (no protocol or www.). Lists ads linking to this domain. Mutually exclusive with advertiserId/advertiserIds.",
    ),
    country: z.string().regex(/^(?:[A-Za-z]{2}|ALL|all)$/).optional().describe(
        "ISO 3166-1 alpha-2 country code or ALL (default ALL).",
    ),
    limit: z.number().int().min(1).max(500).optional().describe(
        "Maximum ads to return (1–500, or 1–100 when details is true; default 30). Billed at 0.5 credits per 30 ads (min 0.5), plus 0.5 credits per 5 detailed ads.",
    ),
    details: z.boolean().optional().describe(
        "Read each returned ad in full detail (landing page, payer, full text, targeting and reach where available). Adds 0.5 credits per 5 ads detailed and caps limit at 100.",
    ),
    cursor: z.string().min(1).optional().describe(
        "Pagination nextCursor from the previous search response.",
    ),
    mediaType: z.enum(["all", "text", "image", "video"]).optional().describe(
        "Creative format filter (default all).",
    ),
    publisherPlatforms: z.array(
        z.enum(["search", "youtube", "maps", "shopping", "play"]),
    ).min(1).max(1).optional().describe(
        "Single Google surface to filter by: search, youtube, maps, shopping or play.",
    ),
    startDate: zDateDay.optional().describe(
        "Keep ads shown on or after this date (YYYY-MM-DD; must be paired with endDate).",
    ),
    endDate: zDateDay.optional().describe(
        "Keep ads shown on or before this date (YYYY-MM-DD; must be paired with startDate).",
    ),
});
