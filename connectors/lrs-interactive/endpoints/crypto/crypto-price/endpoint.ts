import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base token price and market snapshot",
        summary: "Base token price and market snapshot",
        description:
            "Base token price lookup. Look up Base mainnet ERC-20 token spot prices in USDC and compare direct USDC pools on Uniswap V2, Uniswap V3 and Aerodrome volatile pools. Returns selected pool, holdings, cross-pool spreads and block provenance. Not a market-wide or executable quote; no settlement without a qualifying snapshot.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["token-prices"],
        notes: [
            "Fixed published Direct price: $0.003 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/price",
        headers: { "X-LRS-Max-MicroUSD": "3000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.003 },
            label: "request",
        },
    },
});
