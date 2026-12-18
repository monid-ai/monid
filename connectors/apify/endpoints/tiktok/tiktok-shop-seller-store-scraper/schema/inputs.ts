import { z } from "zod";

/**
 * studio001/tiktok-shop-seller-store-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~tiktok-shop-seller-store-scraper/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokShopSellerStoreScraperBody = z.object({
    storeUrls: z.array(z.string()).describe(
        "TikTok Shop US storefront URLs or numeric seller IDs (e.g. 'https://shop.tiktok.com/us/store/medicube-us/7495514739648989419' or '7495514739648989419').",
    ),
    maxProductsPerStore: z.number().int().min(1).max(100).describe(
        "Maximum number of catalog products extracted per seller storefront (1 to 100).",
    ).optional(),
    includeSkuDetails: z.boolean().describe(
        "When enabled, fetches each store product's full PDP page for SKU variants, stock counts, specifications, and verified review samples (billed at store-pdp-enriched rate).",
    ).optional(),
    sortBy: z.enum([
        "default",
        "top_selling",
        "price_asc",
        "price_desc",
        "top_rated",
    ]).describe("Order products within each store catalog.").optional(),
    minSoldCount: z.number().int().min(0).describe(
        "Filter out store catalog products below this lifetime sold count (0 disables filter).",
    ).optional(),
    minRating: z.number().min(0).max(5).describe(
        "Filter out store products below this star rating (0 to 5; 0 disables filter).",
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
