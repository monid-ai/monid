import { z } from "zod";

/**
 * studio001/tiktok-shop-products-sellers-api — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~tiktok-shop-products-sellers-api/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zTiktokShopProductsSellersApiBody = z.object({
    categoryUrls: z.array(z.string()).describe(
        "TikTok Shop US category URLs (e.g. 'https://shop.tiktok.com/us/c/beauty-personal-care/601450'), slugs ('womenswear-underwear'), or numeric category IDs ('601450').",
    ).optional(),
    mode: z.enum([
        "auto",
        "category",
        "keyword",
        "product",
        "store",
        "categories_catalog",
    ]).describe(
        "Use 'auto' to auto-route from supplied inputs, or pick an explicit mode: 'category', 'keyword', 'product', 'store', or 'categories_catalog'.",
    ).optional(),
    queries: z.array(z.string()).describe(
        "Product search phrases routed to TikTok Shop US /us/k/ (e.g. 'korean skincare', 'vitamin c serum', 'led face mask').",
    ).optional(),
    productUrls: z.array(z.string()).describe(
        "Direct TikTok Shop PDP URLs or 19-digit product IDs for deep SKU, stock, seller & verified review extraction.",
    ).optional(),
    storeUrls: z.array(z.string()).describe(
        "TikTok Shop seller storefront URLs or numeric seller IDs (e.g. 'https://shop.tiktok.com/us/store/medicube-us/7495514739648989419' or '7495514739648989419').",
    ).optional(),
    includeProductDetails: z.boolean().describe(
        "When enabled on category, keyword, or store runs, fetches each product's full PDP page for SKU variants, stock counts, seller totals, and verified review samples (billed at product-detail-scraped rate).",
    ).optional(),
    maxProductsPerTarget: z.number().int().min(1).max(100).describe(
        "Maximum number of products returned per category, keyword, or store URL (1 to 100).",
    ).optional(),
    minSoldCount: z.number().int().min(0).describe(
        "Filter out products with fewer lifetime units sold than this threshold (0 disables filter).",
    ).optional(),
    minRating: z.number().min(0).max(5).describe(
        "Filter out products below this star rating (e.g. 4.3). Use 0 to include all ratings.",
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
