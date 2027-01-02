import { z } from "zod";

/** Mirrors `GET /v1/facebook/ads/search` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsFacebookFacebookAdsSearchQueryParams = z.object({
    q: z.string().min(1).max(200).describe("Keyword or phrase."),
    search_type: z.enum(["keyword_unordered", "keyword_exact_phrase"]).describe(
        "keyword_unordered (default: all the words, any order) or keyword_exact_phrase.",
    ).optional(),
    country: z.string().max(3).describe(
        "ISO 3166-1 alpha-2 country the ads reached (US, GB, DE\u2026), or ALL (default).",
    ).optional(),
    status: z.enum(["active", "inactive", "all"]).describe(
        "active (default), inactive, or all.",
    ).optional(),
    media_type: z.enum([
        "all",
        "image",
        "video",
        "meme",
        "image_and_meme",
        "none",
    ]).describe(
        "all (default), image, video, meme (image with text), image_and_meme, none (text only).",
    ).optional(),
    ad_type: z.enum([
        "all",
        "political_and_issue_ads",
        "housing",
        "employment",
        "credit",
        "financial",
    ]).describe(
        "all (default), or one of Meta\u2019s special ad categories: political_and_issue_ads, housing, employment, credit, financial.",
    ).optional(),
    sort_by: z.enum([
        "total_impressions",
        "relevancy_monthly_grouped",
        "total_active_time",
    ]).describe(
        "total_impressions (default, high to low), relevancy_monthly_grouped (most recent), or total_active_time (longest-running first, within each page of 30).",
    ).optional(),
    language: z.string().max(100).describe(
        "Comma-separated ISO 639-1 languages of the ad text (en,es).",
    ).optional(),
    publisher_platforms: z.string().max(200).describe(
        "Comma-separated placements: facebook, instagram, audience_network, messenger, whatsapp, threads, oculus.",
    ).optional(),
    start_date: z.string().describe(
        "YYYY-MM-DD: only ads delivered on or after this day.",
    ).optional(),
    end_date: z.string().describe(
        "YYYY-MM-DD: only ads delivered on or before this day.",
    ).optional(),
    after: z.string().min(8).max(1000).regex(/^[A-Za-z0-9_=-]+$/).describe(
        "The previous page\u2019s `page_info.end_cursor`; keep the other filters the same.",
    ).optional(),
}).strict();
