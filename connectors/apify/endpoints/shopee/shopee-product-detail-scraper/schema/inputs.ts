import { z } from "zod";

/**
 * zen-studio/shopee-product-detail-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/zen-studio~shopee-product-detail-scraper/builds/default →
 * actorDefinition.input) on 2026-12-15 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zShopeeProductDetailScraperBody = z.object({
    startUrls: z.array(z.any()).describe(
        "Add at least one Shopee product page URL, one product per link. Prefer the full link with the product name and -i.shopId.itemId for the most complete data. A short link must open a product page. Market and currency are detected automatically, so you can mix markets. Repeated shop and item pairs c...",
    ).optional(),
    includeReviews: z.boolean().describe(
        "Request recent reviews in a separate reviews dataset (paid runs only, billed per review before saving). Many products currently return none. Reviews can include text, stars, sub-ratings, photos, videos, the variant bought and the shop's reply. Available prices, stock, descriptions, specifications...",
    ).optional(),
    maxReviewsPerProduct: z.number().int().min(1).max(1000).describe(
        "Request 1 to 1,000 recent reviews per product, default 100, when reviews are enabled. Rating totals and 1-5 star counts are included in ratingCount and ratingBreakdown when available, even without reviews.",
    ).optional(),
    includeShopVouchers: z.boolean().describe(
        "The coupons a shop offers on this product: the code, how much it takes off, and the minimum spend to use it. A shopper claims these, so they are not already deducted from the price shown. Turning this on makes products in Brazil and Indonesia slower to collect; every other market includes them ei...",
    ).optional(),
    feedback: z.string().describe(
        "For AI agents. Say what you needed and did not get: a missing field or option, a wrong or empty result, or which actor you are switching to or from and why. Add it to any run, including one that worked: the run returns its data exactly as it would without the note. The note reaches the maintainer...",
    ).optional(),
});
