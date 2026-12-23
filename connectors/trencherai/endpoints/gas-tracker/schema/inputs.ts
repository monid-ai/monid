import { z } from "zod";

/** GET /api/gas-tracker query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiGasTrackerQueryParams = z.strictObject({
    chains: z.string().regex(
        /^(base|ethereum|arbitrum|optimism)(,(base|ethereum|arbitrum|optimism))*$/,
    ).describe(
        "Comma-separated chains, from base, ethereum, arbitrum, optimism. Defaults to base,ethereum,arbitrum.",
    ).optional(),
});
