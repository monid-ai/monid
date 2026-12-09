import { z } from "zod";

/**
 * studio001/coupang-search-detail-pro-api — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zCoupangSearchDetailProApiOutputItem = z.object({
    mode: z.string().optional(),
    query: z.string().optional(),
    sort: z.string().optional(),
    page: z.number().int().optional(),
    rank: z.number().int().optional(),
    organicRank: z.number().int().optional(),
    productId: z.string().optional(),
    itemId: z.string().optional(),
    vendorItemId: z.string().optional(),
    productName: z.string().optional(),
    brandName: z.string().optional(),
    categoryPath: z.string().optional(),
    currency: z.string().optional(),
    salePrice: z.number().optional(),
    originalPrice: z.number().optional(),
    discountRate: z.number().optional(),
    unitPriceText: z.string().optional(),
    rating: z.number().optional(),
    reviewCount: z.number().int().optional(),
    isAd: z.boolean().optional(),
    isRocket: z.boolean().optional(),
    isRocketMerchant: z.boolean().optional(),
    isRocketGlobal: z.boolean().optional(),
    isTomorrowDelivery: z.boolean().optional(),
    isCoupangPick: z.boolean().optional(),
    freeShipping: z.boolean().optional(),
    isSoldOut: z.boolean().optional(),
    isLowStock: z.boolean().optional(),
    deliveryDateText: z.string().optional(),
    shippingInfoText: z.string().optional(),
    cashbackText: z.string().optional(),
    couponText: z.string().optional(),
    sellerName: z.string().optional(),
    description: z.string().optional(),
    badges: z.array(z.string()).optional(),
    images: z.array(z.string()).optional(),
    specifications: z.record(z.string(), z.any()).optional(),
    options: z.array(z.any()).optional(),
    imageUrl: z.string().optional(),
    productUrl: z.string().optional(),
    status: z.string().optional(),
    error: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zCoupangSearchDetailProApiOutput = z.array(
    zCoupangSearchDetailProApiOutputItem.or(z.record(z.string(), z.unknown())),
);
