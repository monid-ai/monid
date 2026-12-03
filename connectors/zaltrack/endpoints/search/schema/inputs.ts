import { z } from "zod";

/**
 * /search query params — mirrors the vendor OpenAPI
 * (https://www.zaltrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zZalTrackSearchQueryParams = z.strictObject({
    query: z.string().min(1).describe(
        "Search keywords.",
    ),
    marketplace: z.enum(["de", "fr", "it", "es", "co.uk"])
        .describe(
            "Zalando store, `de` for zalando.de.",
        ).optional(),
});
