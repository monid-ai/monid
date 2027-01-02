import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiGasTrackerQueryParams } from "./schema/inputs.ts";

/** GET /api/gas-tracker: $0.001 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Gas Tracker",
        summary:
            "Live EVM gas price, priority fee, and estimated transfer and swap costs.",
        description:
            "Returns the current gas price, priority fee, and estimated ETH cost of a simple transfer and a swap on Base, Ethereum, Arbitrum, and Optimism.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "$0.001 USDC per successful call, paid over x402 v2 on Base.",
        ],
    },
    request: { method: "GET", path: "/api/gas-tracker" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiGasTrackerQueryParams.extend({
                chains: zTrencheraiGasTrackerQueryParams.shape.chains.unwrap()
                    .default("base,ethereum,arbitrum"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.001" USD; 402 accepts[0].amount
            // "1000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
