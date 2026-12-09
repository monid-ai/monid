import { z } from "zod";

/**
 * studio001/tiktok-shop-best-sellers-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~tiktok-shop-best-sellers-scraper/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokShopBestSellersScraperBody = z.object({
    categories: z.array(z.string()).describe(
        "TikTok Shop US category IDs (e.g. '601450'), L1 slugs ('womenswear-underwear', 'home-supplies', 'beauty-personal-care'), full /us/c/... URLs, ['all'] (all 28 L1 categories), or curated presets: 'ai-ugc-safe' / 'fashion-home' (Womenswear, Fashion Accessories, Shoes, Luggage & Bags, Home Supplies, ...",
    ),
    queries: z.array(z.string()).describe(
        "Optional TikTok Shop US search keywords to rank alongside or instead of categories (e.g. 'korean skincare', 'lip stain').",
    ).optional(),
    maxProductsPerCategory: z.number().int().min(1).max(100).describe(
        "Maximum ranked best sellers retained per category or keyword target (1 to 100).",
    ).optional(),
    sortBy: z.enum([
        "top_selling",
        "estimated_gmv",
        "highest_discount",
        "top_rated",
    ]).describe(
        "Deterministic ranking criterion applied before emitting rank_position (1..N).",
    ).optional(),
    minSoldCount: z.number().int().min(0).describe(
        "Exclude products with fewer lifetime units sold than this threshold (0 disables filter).",
    ).optional(),
    maxPriceUsd: z.number().min(0).describe(
        "Exclude products priced above this USD threshold (0 disables filter).",
    ).optional(),
    minRating: z.number().min(0).max(5).describe(
        "Exclude products below this star rating (0 to 5; 0 disables filter).",
    ).optional(),
    deduplicateAcrossCategories: z.boolean().describe(
        "When scanning multiple categories and/or queries, deduplicate repeating product_id entries before assigning final rank_position.",
    ).optional(),
    maxConcurrency: z.number().int().min(1).max(4).describe(
        "Maximum parallel HTTP/2 SSR fetches (1 to 4).",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Defaults to US Apify Datacenter proxies (`useApifyProxy: true`, `apifyProxyCountry: 'US'`) to prevent non-US edge 404 geo-blocks, with bounded 1-shot US Residential fallback.",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional hard Pay-Per-Event USD limit; halts extraction gracefully before overspending.",
    ).optional(),
});
