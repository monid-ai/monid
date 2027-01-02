import { z } from "zod";

/** GET /api/wallet-profile query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiWalletProfileQueryParams = z.strictObject({
    address: z.string().regex(/^0x[0-9a-fA-F]{40}$/).describe(
        "EVM address, 0x followed by 40 hex characters. Example: 0xd3c3b0b35a9252f438ac3c86ca0ce18caa02ccab.",
    ),
    chain: z.enum(["base", "ethereum", "arbitrum", "optimism"]).describe(
        "Target EVM chain: base, ethereum, arbitrum, or optimism. Defaults to base.",
    ).optional(),
    include: z.string().regex(
        /^(balances|code|nonce)(,(balances|code|nonce))*$/,
    ).describe(
        "Comma-separated sections to return, from balances, code, nonce. Defaults to balances,code,nonce.",
    ).optional(),
});
