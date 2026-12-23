import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Shopify or DTC brand root domain to X-ray (e.g. "allbirds.com" or "gymshark.com").',
        ),
    "brand_name": z.string().min(2).max(80).describe(
        "Optional brand name override for Meta and TikTok ad-library searches.",
    ).optional(),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            'Two-letter ISO country code for active ad-library probes (default "US").',
        ),
});
