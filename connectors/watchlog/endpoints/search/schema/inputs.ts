import { z } from "zod";

/**
 * /search query params — mirrors the vendor OpenAPI
 * (https://www.watchlog.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zWatchlogSearchQueryParams = z.strictObject({
    query: z.string().min(1).describe(
        "Search keywords.",
    ),
    marketplace: z.enum(["com", "eu", "co.uk"])
        .describe(
            "Currency of the prices: `com` (USD), `eu` (EUR) or `co.uk` (GBP).",
        ).optional(),
});
