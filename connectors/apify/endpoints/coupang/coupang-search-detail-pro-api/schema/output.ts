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
    mode: z.any().optional(),
    query: z.any().optional(),
    sort: z.any().optional(),
    page: z.any().optional(),
    rank: z.any().optional(),
    organicRank: z.any().optional(),
    productId: z.any().optional(),
    itemId: z.any().optional(),
    vendorItemId: z.any().optional(),
    productName: z.any().optional(),
    brandName: z.any().optional(),
    categoryPath: z.any().optional(),
    currency: z.any().optional(),
    salePrice: z.any().optional(),
    originalPrice: z.any().optional(),
    discountRate: z.any().optional(),
    unitPriceText: z.any().optional(),
    rating: z.any().optional(),
    reviewCount: z.any().optional(),
    isAd: z.any().optional(),
    isRocket: z.any().optional(),
    isRocketMerchant: z.any().optional(),
    isRocketGlobal: z.any().optional(),
    isTomorrowDelivery: z.any().optional(),
    isCoupangPick: z.any().optional(),
    freeShipping: z.any().optional(),
    isSoldOut: z.any().optional(),
    isLowStock: z.any().optional(),
    deliveryDateText: z.any().optional(),
    shippingInfoText: z.any().optional(),
    cashbackText: z.any().optional(),
    couponText: z.any().optional(),
    sellerName: z.any().optional(),
    description: z.any().optional(),
    badges: z.any().optional(),
    images: z.any().optional(),
    specifications: z.any().optional(),
    options: z.any().optional(),
    imageUrl: z.any().optional(),
    productUrl: z.any().optional(),
    status: z.any().optional(),
    error: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zCoupangSearchDetailProApiOutput = z.array(
    zCoupangSearchDetailProApiOutputItem.or(z.record(z.string(), z.unknown())),
);
