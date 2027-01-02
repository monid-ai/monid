import { z } from "zod";

/**
 * brandofsacrifice/google-play-reviews-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/brandofsacrifice~google-play-reviews-scraper/builds/default →
 * actorDefinition.input) on 2026-12-31 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zGooglePlayReviewsScraperBody = z.object({
    "appIdOrUrl": z.string().describe(
        "Google Play package ID (e.g. com.spotify.music), Play Store URL, or Apple App Store numeric ID / URL.",
    ),
    "store": z.enum(["auto", "google_play", "apple_app_store"]).describe(
        "Auto-detect store from appIdOrUrl, or force google_play / apple_app_store.",
    ).optional(),
    "sortBy": z.enum(["newest", "relevant", "rating"]).describe(
        "Review sort order: newest, relevant, or rating.",
    ).optional(),
    "maxReviews": z.number().int().min(1).max(500).describe(
        "Maximum number of scrubbed reviews to return (1-500).",
    ).optional(),
    "ratingFilter": z.number().int().min(0).max(5).describe(
        "Filter by exact star rating (1-5). Set 0 to return all ratings.",
    ).optional(),
    "language": z.string().describe(
        "Two-letter language code for Google Play reviews (e.g. en, fr).",
    ).optional(),
    "country": z.string().describe(
        "Two-letter storefront country code (e.g. us, ca, gb).",
    ).optional(),
    "keywords": z.string().describe(
        "Comma-separated keywords; keep reviews matching at least one term.",
    ).optional(),
    "uniqueOnly": z.boolean().describe(
        "Remove duplicate review IDs from output dataset.",
    ).optional(),
    "appVersion": z.string().describe(
        "Optional exact app version string to filter reviews.",
    ).optional(),
});
