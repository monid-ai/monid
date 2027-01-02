import { z } from "zod";

/** GET /api/score-token query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiScoreTokenQueryParams = z.strictObject({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe(
        "Base token contract address, 0x followed by 40 hex characters. Example: 0x4ed4e862860bed51a9570b96d89af5e1b0efefed.",
    ),
});
