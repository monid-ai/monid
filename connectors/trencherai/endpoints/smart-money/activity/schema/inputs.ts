import { z } from "zod";

/** GET /api/smart-money/activity query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiSmartMoneyActivityQueryParams = z.strictObject({
    hours: z.number().min(0).describe(
        "Lookback window in hours. Defaults to 24.",
    ).optional(),
    limit: z.number().int().min(1).describe(
        "Maximum number of activity items to return. Defaults to 25.",
    ).optional(),
});
