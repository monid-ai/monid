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
    status: z.string().optional(),
    recordType: z.string().optional(),
    target: z.string().optional(),
    targetType: z.string().optional(),
    handle: z.string().optional(),
    name: z.string().optional(),
    appUrl: z.string().optional(),
    iconUrl: z.string().optional(),
    developerName: z.string().optional(),
    developerUrl: z.string().optional(),
    rating: z.number().optional(),
    reviewCount: z.number().int().optional(),
    pricingSummary: z.string().optional(),
    pricingPlans: z.array(z.any()).optional(),
    categories: z.array(z.any()).optional(),
    builtForShopify: z.boolean().optional(),
    tagline: z.string().optional(),
    description: z.string().optional(),
    launchedDate: z.string().optional(),
    features: z.array(z.any()).optional(),
    rank: z.number().int().optional(),
    reviewId: z.string().optional(),
    merchantName: z.string().optional(),
    merchantCountry: z.string().optional(),
    timeUsingApp: z.string().optional(),
    reviewDate: z.string().optional(),
    reviewBody: z.string().optional(),
    developerReply: z.string().optional(),
    developerReplyDate: z.string().optional(),
    reviewUrl: z.string().optional(),
    extractedAt: z.string().optional(),
    idempotencyKey: z.string().optional(),
    error: z.string().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zShopifyAppStoreIntelApiOutput = z.array(
    zShopifyAppStoreIntelApiOutputItem.or(z.record(z.string(), z.unknown())),
);
