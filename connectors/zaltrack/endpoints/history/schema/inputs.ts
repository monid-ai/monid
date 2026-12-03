import { z } from "zod";

/**
 * /history query params — mirrors the vendor OpenAPI
 * (https://www.zaltrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zZalTrackHistoryQueryParams = z.strictObject({
    article_id: z.string().regex(/^[A-Z0-9]{9}-[A-Z0-9]{3}$/).describe(
        "Zalando article reference, such as NI112N022-A11.",
    ),
    marketplace: z.enum(["de", "fr", "it", "es", "co.uk"])
        .describe(
            "Zalando store, `de` for zalando.de.",
        ).optional(),
    days: z.number().int().min(1).max(730).describe(
        "History period in days. Default 90; the free plan reads the last 30.",
    ).optional(),
});
