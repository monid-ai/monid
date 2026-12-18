import { z } from "zod";

/**
 * studio001/oliveyoung-global-kr-beauty-api — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zOliveyoungGlobalKrBeautyApiOutputItem = z.object({
    storefront: z.any().optional(),
    mode: z.any().optional(),
    query: z.any().optional(),
    rank: z.any().optional(),
    productId: z.any().optional(),
    productName: z.any().optional(),
    originalProductName: z.any().optional(),
    brandName: z.any().optional(),
    originalBrandName: z.any().optional(),
    categoryName: z.any().optional(),
    currency: z.any().optional(),
    regularPrice: z.any().optional(),
    salePrice: z.any().optional(),
    discountRate: z.any().optional(),
    rating: z.any().optional(),
    reviewCount: z.any().optional(),
    isSoldOut: z.any().optional(),
    isBestSeller: z.any().optional(),
    todaySpecial: z.any().optional(),
    quickDelivery: z.any().optional(),
    imageUrl: z.any().optional(),
    productUrl: z.any().optional(),
    status: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zOliveyoungGlobalKrBeautyApiOutput = z.array(
    zOliveyoungGlobalKrBeautyApiOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
