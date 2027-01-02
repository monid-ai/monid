import { z } from "zod";

/**
 * studio001/google-ads-transparency-direct-rpc — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-09 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zGoogleAdsTransparencyDirectRpcOutputItem = z.object({
    target: z.any().optional(),
    advertiserId: z.any().optional(),
    advertiserName: z.any().optional(),
    domain: z.any().optional(),
    creativeId: z.any().optional(),
    format: z.any().optional(),
    region: z.any().optional(),
    firstShownAt: z.any().optional(),
    lastShownAt: z.any().optional(),
    previewUrl: z.any().optional(),
    adTransparencyUrl: z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zGoogleAdsTransparencyDirectRpcOutput = z.array(
    zGoogleAdsTransparencyDirectRpcOutputItem.or(
        z.record(z.string(), z.unknown()),
    ),
);
