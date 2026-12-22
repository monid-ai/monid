import { z } from "zod";

export const zBody = z.strictObject({
    "protocol": z.string().min(2).max(80).describe(
        'DeFi protocol slug or name (e.g. "aave", "uniswap", "lido", "pendle").',
    ),
    "token_symbol": z.string().min(2).max(16).describe(
        'Optional governance token ticker for Surf token-unlock schedule lookup (e.g. "AAVE", "UNI", "ARB").',
    ).optional(),
    "x_handle": z.string().min(2).max(40).describe(
        "Optional protocol X (Twitter) handle without @ for 30-day crypto mindshare lookup.",
    ).optional(),
    "chain": z.enum([
        "ethereum",
        "polygon",
        "bsc",
        "arbitrum",
        "optimism",
        "base",
        "avalanche",
        "fantom",
        "solana",
    ]).describe(
        "Optional blockchain network filter for Surf DeFi TVL and revenue time-series.",
    ).optional(),
});
