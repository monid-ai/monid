import { z } from "zod";

/**
 * brandofsacrifice/shopify-products-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-31 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zShopifyProductsScraperOutputItem = z.object({
    "storeDomain": z.string().describe("Shopify storefront domain.").optional(),
    "productId": z.string().describe("Product ID.").optional(),
    "title": z.string().describe("Product title.").optional(),
    "handle": z.string().describe("URL handle.").optional(),
    "vendor": z.string().describe("Vendor/brand.").optional(),
    "productType": z.string().describe("Product category/type.").optional(),
    "inStock": z.boolean().describe("Whether any variant is available.")
        .optional(),
    "minPrice": z.any().describe("Lowest variant price.").optional(),
    "maxPrice": z.any().describe("Highest variant price.").optional(),
    "variantCount": z.number().int().describe("Total variants.").optional(),
    "productUrl": z.string().describe("Canonical product URL.").optional(),
    "tags": z.array(z.string()).describe("Product tags.").optional(),
    "skus": z.array(z.string()).describe("Variant SKUs (up to 25).").optional(),
    "updatedAt": z.any().describe("Last product update timestamp.").optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zShopifyProductsScraperOutput = z.array(
    zShopifyProductsScraperOutputItem.or(z.record(z.string(), z.unknown())),
);