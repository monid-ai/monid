import { z } from "zod";

/**
 * studio001/shopify-app-store-intel-api — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zShopifyAppStoreIntelApiOutputItem = z.object({
    status: z.any().optional(),
    recordType: z.any().optional(),
    target: z.any().optional(),
    targetType: z.any().optional(),
    handle: z.any().optional(),
    name: z.any().optional(),
    appUrl: z.any().optional(),
    iconUrl: z.any().optional(),
    developerName: z.any().optional(),
    developerUrl: z.any().optional(),
    rating: z.any().optional(),
    reviewCount: z.any().optional(),
    pricingSummary: z.any().optional(),
    pricingPlans: z.any().optional(),
    categories: z.any().optional(),
    builtForShopify: z.any().optional(),
    tagline: z.any().optional(),
    description: z.any().optional(),
    launchedDate: z.any().optional(),
    features: z.any().optional(),
    rank: z.any().optional(),
    reviewId: z.any().optional(),
    merchantName: z.any().optional(),
    merchantCountry: z.any().optional(),
    timeUsingApp: z.any().optional(),
    reviewDate: z.any().optional(),
    reviewBody: z.any().optional(),
    developerReply: z.any().optional(),
    developerReplyDate: z.any().optional(),
    reviewUrl: z.any().optional(),
    extractedAt: z.any().optional(),
    idempotencyKey: z.any().optional(),
    error: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zShopifyAppStoreIntelApiOutput = z.array(
    zShopifyAppStoreIntelApiOutputItem.or(z.record(z.string(), z.unknown())),
);
