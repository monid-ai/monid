import { z } from "zod";

/** GET /api/anti-bundler query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiAntiBundlerQueryParams = z.strictObject({
    address: z.string().regex(
        /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/,
    ).describe(
        "Token contract address: 0x followed by 40 hex characters on Base or BSC, or a base58 mint on Solana. Example: 0x4ed4e862860bed51a9570b96d89af5e1b0efefed.",
    ),
    chain: z.enum(["base", "bsc", "solana"]).describe(
        "Target blockchain: base, bsc, or solana. Defaults to base.",
    ).optional(),
    creator: z.string().min(1).describe(
        "Optional creator or dev wallet address override.",
    ).optional(),
});
