import { z } from "zod";

/**
 * brandofsacrifice/shopify-products-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/brandofsacrifice~shopify-products-scraper/builds/default →
 * actorDefinition.input) on 2026-12-31 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zShopifyProductsScraperBody = z.object({
    "storeDomainOrUrl": z.string().describe(
        "Public Shopify storefront domain or URL (e.g. gymshark.com).",
    ),
    "maxProducts": z.number().int().min(1).max(250).describe(
        "Maximum number of Shopify products to return (1-250).",
    ).optional(),
    "inStockOnly": z.boolean().describe(
        "Return only products with at least one available variant.",
    ).optional(),
    "searchKeyword": z.string().describe(
        "Optional keyword matching product title, type, or tags.",
    ).optional(),
});
