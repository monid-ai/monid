import { z } from "zod";

/**
 * /history query params — mirrors the vendor OpenAPI
 * (https://www.bricktrack.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zBrickTrackHistoryQueryParams = z.strictObject({
    set_number: z.string().regex(/^[0-9]{4,7}$/).describe(
        "LEGO set number, 4 to 7 digits, such as 75192.",
    ),
    marketplace: z.enum(["com", "co.uk", "de", "fr"])
        .describe(
            "LEGO store, `com` for lego.com/en-us.",
        ).optional(),
    days: z.number().int().min(1).max(730).describe(
        "History period in days. Default 90; the free plan reads the last 30.",
    ).optional(),
});
