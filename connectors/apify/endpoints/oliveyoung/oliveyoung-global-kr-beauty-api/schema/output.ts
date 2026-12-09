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
    storefront: z.string().optional(),
    mode: z.string().optional(),
    query: z.string().optional(),
    rank: z.number().int().optional(),
    productId: z.string().optional(),
    productName: z.string().optional(),
    originalProductName: z.string().optional(),
    brandName: z.string().optional(),
    originalBrandName: z.string().optional(),
    categoryName: z.string().optional(),
    currency: z.string().optional(),
    regularPrice: z.number().optional(),
    salePrice: z.number().optional(),
    discountRate: z.number().optional(),
    rating: z.number().optional(),
    reviewCount: z.number().int().optional(),
    isSoldOut: z.boolean().optional(),
    isBestSeller: z.boolean().optional(),
    todaySpecial: z.boolean().optional(),
    quickDelivery: z.boolean().optional(),
    imageUrl: z.string().optional(),
    productUrl: z.string().optional(),
    status: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zOliveyoungGlobalKrBeautyApiOutput = z.array(
    zOliveyoungGlobalKrBeautyApiOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
