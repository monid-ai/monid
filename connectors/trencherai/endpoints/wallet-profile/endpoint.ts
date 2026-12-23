import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiWalletProfileQueryParams } from "./schema/inputs.ts";

/** GET /api/wallet-profile: $0.005 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Wallet Profile",
        summary:
            "On-chain profile of an EVM wallet or contract: balances, code, and nonce.",
        description:
            "Inspects one EVM wallet or contract on Base, Ethereum, Arbitrum, or Optimism and returns its native ETH balance, official USDC balance, whether it is an EOA or a contract (including delegated EOAs), and its transaction count (nonce).",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "$0.005 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/wallet-profile" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiWalletProfileQueryParams.extend({
                chain: zTrencheraiWalletProfileQueryParams.shape.chain.unwrap()
                    .default("base"),
                include: zTrencheraiWalletProfileQueryParams.shape.include
                    .unwrap().default("balances,code,nonce"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.005" USD; 402 accepts[0].amount
            // "5000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
