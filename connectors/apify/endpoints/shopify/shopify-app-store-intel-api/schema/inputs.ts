import { z } from "zod";

/**
 * studio001/shopify-app-store-intel-api — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~shopify-app-store-intel-api/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zShopifyAppStoreIntelApiBody = z.object({
    targets: z.array(z.string()).describe(
        'List of search keywords (e.g. "email marketing"), direct app handles (e.g. "klaviyo-email-marketing"), app URLs ("https://apps.shopify.com/klaviyo-email-marketing"), or category URLs ("https://apps.shopify.com/categories/marketing-and-conversion-marketing-email-marketing/all").',
    ).optional(),
    maxAppsPerTarget: z.number().int().min(1).max(100).describe(
        "Maximum number of apps to extract per search keyword or category URL (1 to 100). Direct app handles always return 1 app.",
    ).optional(),
    includeAppDetails: z.boolean().describe(
        "When true, fetches each app's detail page to enrich developer info, structured pricingPlans, categories, launch date, features, and full description.",
    ).optional(),
    includeReviews: z.boolean().describe(
        "When true, fetches paginated merchant reviews (merchant name, country, tenure, rating, body, developer reply) for each matched app.",
    ).optional(),
    maxReviewsPerApp: z.number().int().min(1).max(100).describe(
        "Maximum number of merchant reviews to extract per app when includeReviews is true (1 to 100).",
    ).optional(),
    minRating: z.number().min(0).max(5).describe(
        "Only include apps with rating >= minRating (0 to 5). Default 0 keeps all apps including unrated new launches.",
    ).optional(),
    maxConcurrency: z.number().int().min(1).max(4).describe(
        "Polite concurrency semaphore for Shopify App Store SSR requests (bounded 1-4).",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional Pay-Per-Event spending limit for this run.",
    ).optional(),
});
