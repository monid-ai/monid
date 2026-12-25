import { z } from "zod";

export const zZaptollTokenVerdictQueryParams = z.object({
    address: z.string().min(1).max(100).describe(
        "Token mint or contract address, or a wallet address. Solana base58 or EVM 0x address. Example: JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN.",
    ),
    chain: z.enum(["solana", "ethereum", "base", "bsc", "arbitrum", "polygon"])
        .optional().describe(
            "Chain. Default: solana for base58 addresses, ethereum for 0x addresses.",
        ),
    kind: z.enum(["auto", "token", "wallet"]).optional().describe(
        "auto (default) detects token or wallet. Set token or wallet to insist on one.",
    ),
});
