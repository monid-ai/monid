import { z } from "zod";

/**
 * `GET /search?engine=google_ads_transparency_center` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-ads-transparency-center-api (D25).
 */
export const zQuery = z.object({
    advertiser_id: z.string().optional().describe(
        "AR followed by 20 digits, or several comma-separated; send domain or advertiser_id.",
    ),
    domain: z.string().optional().describe(
        "The advertiser's domain, e.g. tesla.com; send domain or advertiser_id.",
    ),
    region: z.string().optional().describe(
        "Two-letter country code or region code; ANYWHERE by default.",
    ),
    platform: z.enum([
        "google_play",
        "google_maps",
        "google_search",
        "google_shopping",
        "youtube",
    ]).optional().describe(
        "Platform to filter ads by.",
    ),
    time_period: z.string().optional().describe(
        "A preset or a YYYY-MM-DD..YYYY-MM-DD range.",
    ),
    ad_format: z.enum(["text", "image", "video"]).optional().describe(
        "Format of ads to filter by.",
    ),
    num: z.number().int().min(1).max(100).optional().describe(
        "Ads per page.",
    ),
    next_page_token: z.string().optional().describe(
        "The `pagination.next_page_token` of the previous answer, to get the next page.",
    ),
}).strict();
