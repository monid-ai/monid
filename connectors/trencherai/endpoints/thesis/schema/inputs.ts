import { z } from "zod";

/** GET /api/thesis query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiThesisQueryParams = z.strictObject({
    address: z.string().regex(
        /^(0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{32,44})$/,
    ).describe(
        "Optional token contract address for token mode; omit for feed mode. 0x followed by 40 hex characters on Base or BSC, or a base58 mint on Solana.",
    ).optional(),
    chain: z.enum(["base", "bsc", "solana"]).describe(
        "Target blockchain: base, bsc, or solana. Defaults to base.",
    ).optional(),
    limit: z.number().int().min(1).describe(
        "Maximum items to return in feed mode. Defaults to 20.",
    ).optional(),
    news_hours: z.number().min(0).describe(
        "Lookback window in hours for breaking news matching. Defaults to 24.",
    ).optional(),
});
