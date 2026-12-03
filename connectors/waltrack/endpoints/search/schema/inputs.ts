import { z } from "zod";

/**
 * /search query params — mirrors the vendor OpenAPI
 * (https://www.waltrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zWaltrackSearchQueryParams = z.strictObject({
    query: z.string().min(1).describe(
        "Search keywords.",
    ),
    marketplace: z.enum(["com"])
        .describe(
            "Walmart store: always `com` (walmart.com).",
        ).optional(),
});
