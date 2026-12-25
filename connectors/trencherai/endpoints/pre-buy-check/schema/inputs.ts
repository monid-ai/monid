import { z } from "zod";

/** GET /api/pre-buy-check query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiPreBuyCheckQueryParams = z.strictObject({
    address: z.string().regex(
        /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/,
    ).describe(
        "Token contract address: 0x followed by 40 hex characters on Base or BSC, or a base58 mint on Solana. Example: 0x4ed4e862860bed51a9570b96d89af5e1b0efefed.",
    ),
    chain: z.enum(["base", "bsc", "solana"]).describe(
        "Target blockchain: base, bsc, or solana. Defaults to base.",
    ).optional(),
    maxInsiderPct: z.number().min(1).max(100).describe(
        "Maximum allowed insider, bundler, or dev supply percentage before FAIL, from 1 to 100. Defaults to 25.",
    ).optional(),
    minScore: z.number().min(0).max(100).describe(
        "Minimum token score from 0 to 100 required for PASS. Defaults to 65.",
    ).optional(),
    checks: z.string().regex(
        /^(anti-bundler|score|thesis)(,(anti-bundler|score|thesis))*$/,
    ).describe(
        "Comma-separated modules to run, from anti-bundler, score, thesis. Defaults to anti-bundler,score,thesis.",
    ).optional(),
});
