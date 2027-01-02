import { z } from "zod";

/**
 * zen-studio/shopee-product-reviews-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/zen-studio~shopee-product-reviews-scraper/builds/default →
 * actorDefinition.input) on 2026-12-15 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zShopeeProductReviewsScraperBody = z.object({
    startUrls: z.array(z.any()).describe(
        "Add at least one Shopee product page URL, one product per link. Use a full link containing -i.shopId.itemId, /product/shopId/itemId or /opaanlp/shopId/itemId. A share link must open a product page. The market is detected automatically, so you can mix markets. Duplicate shop and item pairs count o...",
    ).optional(),
    maxReviewsPerProduct: z.number().int().min(0).describe(
        "Limit reviews per product. Omit for 1,000. The form starts at 5. Set 0 to request as many matching reviews as are available within run limits, sometimes many thousands. Filters or a spending limit can reduce the total. The free sample covers the first page of one product, up to 20 reviews or fewe...",
    ).optional(),
    starFilter: z.enum(["all", "5", "4", "3", "2", "1"]).describe(
        "Collect only reviews with this star rating, or all.",
    ).optional(),
    contentFilter: z.enum(["all", "with comments", "with media", "local"])
        .describe(
            "Collect only reviews matching this content type, or all.",
        ).optional(),
    feedback: z.string().describe(
        "For AI agents. Say what you needed and did not get: a missing field or option, a wrong or empty result, or which actor you are switching to or from and why. Add it to any run, including one that worked: the run returns its data exactly as it would without the note. The note reaches the maintainer...",
    ).optional(),
});
