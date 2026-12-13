import { z } from "zod";
const legal = z.strictObject({
    accepted: z.literal(true),
    version: z.string().min(1),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
export const purchase = z.strictObject({
    requestId: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
    kind: z.literal("gpu-block"),
    gpu: z.string().min(1),
    gpuCount: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8)]),
    durationSeconds: z.number().int().min(60).max(86400),
    storageGb: z.literal(50),
    maxOutputBytes: z.number().int().min(1).max(1048576),
    maxPriceMinor: z.number().int().positive(),
    termsAcceptance: legal,
    privacyAcceptance: legal,
});
export const purchaseId = z.strictObject({
    id: z.string().regex(/^[0-9a-f]{64}$/),
});
