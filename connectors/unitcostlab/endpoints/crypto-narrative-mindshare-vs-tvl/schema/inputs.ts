import { z } from "zod";

export const body = z.strictObject({
    "protocol": z.string().min(2).max(80).describe(
        'Crypto/DeFi protocol slug or name (e.g. "aave", "hyperliquid", "pendle", "ethena").',
    ),
    "x_handle": z.string().regex(new RegExp("^@?[A-Za-z0-9_]{1,15}$", "u"))
        .describe(
            'Protocol or founder X (Twitter) handle for live mindshare and sentiment telemetry (e.g. "aave", "pendle_fi").',
        ),
    "category": z.string().min(2).max(60).describe(
        'Optional DeFi sector name (e.g. "Lending", "Derivatives", "Yield", "Liquid Staking") for DefiLlama category share.',
    ).optional(),
});
