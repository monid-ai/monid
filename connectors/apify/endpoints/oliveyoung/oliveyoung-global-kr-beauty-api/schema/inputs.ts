import { z } from "zod";

/**
 * studio001/oliveyoung-global-kr-beauty-api — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~oliveyoung-global-kr-beauty-api/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zOliveyoungGlobalKrBeautyApiBody = z.object({
    queries: z.array(z.string()).describe(
        'Product or brand keywords used in search mode (e.g., ["serum", "sunscreen"] for Global or ["선크림", "세럼"] for KR).',
    ).optional(),
    mode: z.enum(["search", "best_sellers", "popular_keywords"]).describe(
        "search: keyword search across Global and/or KR storefronts; best_sellers: Global Top 100 Best Sellers ranking; popular_keywords: real-time trending K-Beauty search terms.",
    ).optional(),
    storefront: z.enum(["global", "kr", "both"]).describe(
        "Select global (global.oliveyoung.com USD/EN, $0 proxy), kr (oliveyoung.co.kr KRW/KO, auto KR Residential on Cloud), or both simultaneously.",
    ).optional(),
    maxProductsPerQuery: z.number().int().min(1).max(200).describe(
        "Maximum number of products to extract per query or Best Sellers ranking (supports automatic pagination up to 200).",
    ).optional(),
    currency: z.string().describe(
        "Currency code for OliveYoung Global API requests (USD, JPY, EUR, SGD, GBP). KR storefront always returns native KRW.",
    ).optional(),
    language: z.string().describe(
        "Language code for OliveYoung Global API responses (en, ja).",
    ).optional(),
    includeDetails: z.boolean().describe(
        "Fetches Global product detail pages (up to first 50 Global search/best_sellers items) to populate schema.org rating, reviewCount, and product description.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Split-proxy default {}: Global (global.oliveyoung.com) stays $0 proxy-free, while KR (oliveyoung.co.kr) automatically routes via KR Residential proxy on Apify Cloud unless explicitly disabled ({useApifyProxy: false}).",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional hard Pay-Per-Event spending limit (USD) for this run. Stops pushing/charging before exceeding this cap.",
    ).optional(),
});
