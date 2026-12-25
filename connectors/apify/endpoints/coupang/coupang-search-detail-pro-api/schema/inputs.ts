import { z } from "zod";

/**
 * studio001/coupang-search-detail-pro-api — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~coupang-search-detail-pro-api/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zCoupangSearchDetailProApiBody = z.object({
    queries: z.array(z.string()).describe(
        "Korean or English Coupang search keywords (used when mode is 'search'). Defaults to [\"선크림\"] if omitted when no productUrls are given.",
    ).optional(),
    mode: z.enum(["search", "detail"]).describe(
        "search: Coupang KR keyword search with organic/ad detection, Rocket badges, ratings & prices; detail: extract full structured product details from Coupang product URLs or numeric product IDs.",
    ).optional(),
    productUrls: z.array(z.string()).describe(
        "Coupang desktop/mobile product URLs (e.g., https://www.coupang.com/vp/products/1473062788?itemId=19169252950&vendorItemId=80265071820) or bare numeric product IDs (used when mode is 'detail').",
    ).optional(),
    sort: z.enum([
        "scoreDesc",
        "salePriceAsc",
        "salePriceDesc",
        "saleCountDesc",
        "latestAsc",
    ]).describe(
        "Coupang SERP sort order (scoreDesc = Coupang Ranking, salePriceAsc = Lowest Price, salePriceDesc = Highest Price, saleCountDesc = Best Selling, latestAsc = Latest).",
    ).optional(),
    maxProductsPerQuery: z.number().int().min(1).max(100).describe(
        "Maximum number of products to extract per keyword in search mode (supports multi-page pagination up to 100).",
    ).optional(),
    excludeAds: z.boolean().describe(
        "Skip sponsored ad placements (srp_product_ads) in search mode to return clean sequential organic rankings (organicRank).",
    ).optional(),
    rocketOnly: z.boolean().describe(
        "Keep only Rocket Delivery / Rocket Merchant / Rocket Fresh / Rocket Global eligible products in search mode.",
    ).optional(),
    minPrice: z.number().int().min(0).describe(
        "Optional lower salePrice bound in Korean Won (KRW) applied in search mode.",
    ).optional(),
    maxPrice: z.number().int().min(0).describe(
        "Optional upper salePrice bound in Korean Won (KRW) applied in search mode.",
    ).optional(),
    minRating: z.number().min(0).max(5).describe(
        "Optional minimum star rating filter in search mode (e.g., 4.5).",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Apify Proxy configuration. Apify UNBLOCKER is pre-configured for reliable zero-browser Coupang access without Akamai blocks (conflicting country flags are auto-normalized at runtime).",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional hard Pay-Per-Event spending cap (USD) for this run. Stops pushing/charging before crossing this cap.",
    ).optional(),
});
