import { z } from "zod";

/**
 * /search query params — mirrors the vendor OpenAPI
 * (https://www.bricktrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zBrickTrackSearchQueryParams = z.strictObject({
    query: z.string().min(1).describe(
        "Search keywords.",
    ),
    marketplace: z.enum(["com", "co.uk", "de", "fr"])
        .describe(
            "LEGO store, `com` for lego.com/en-us.",
        ).optional(),
});
