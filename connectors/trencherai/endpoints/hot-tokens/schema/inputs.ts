import { z } from "zod";

/** GET /api/hot-tokens query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiHotTokensQueryParams = z.strictObject({
    limit: z.number().int().min(1).describe(
        "Maximum number of tokens to return. Defaults to 10.",
    ).optional(),
    min_score: z.number().min(0).max(100).describe(
        "Minimum score threshold from 0 to 100. Defaults to 60.",
    ).optional(),
    hours: z.number().min(0).describe(
        "Lookback window in hours. Defaults to 24.",
    ).optional(),
});
