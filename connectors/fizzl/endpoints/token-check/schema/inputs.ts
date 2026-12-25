import { z } from "zod";

/** presign-guard GET /v1/token query params (openapi.json, 2026-12-16). */
const CHAINS = [
    "solana",
    "base",
    "ethereum",
    "arbitrum",
    "optimism",
    "polygon",
    "bsc",
    "robinhood",
    "avalanche",
    "xlayer",
    "monad",
    "xrpl",
    "algorand",
] as const;

export const zTokenCheckQueryParams = z.object({
    chain: z.enum(CHAINS).describe("Chain the token lives on. Example: base."),
    address: z.string().min(1).describe(
        "Solana mint (base58), EVM token contract (0x…), an XRPL token as " +
            "CURRENCY.rIssuer (e.g. RLUSD.rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De), " +
            "or an Algorand asset id (e.g. 31566704). Example: " +
            "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913 (USDC on Base).",
    ),
});
