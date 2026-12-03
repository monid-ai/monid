import { z } from "zod";

/**
 * /history query params — mirrors the vendor OpenAPI
 * (https://www.waltrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zWaltrackHistoryQueryParams = z.strictObject({
    item_id: z.string().regex(/^[0-9]{6,13}$/).describe(
        "Walmart item ID, the number at the end of a walmart.com/ip/ link.",
    ),
    marketplace: z.enum(["com"])
        .describe(
            "Walmart store: always `com` (walmart.com).",
        ).optional(),
    days: z.number().int().min(1).max(730).describe(
        "History period in days. Default 90; the free plan reads the last 30.",
    ).optional(),
});
