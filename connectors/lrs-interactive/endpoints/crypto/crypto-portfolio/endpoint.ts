import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base wallet portfolio analysis",
        summary: "Base wallet portfolio analysis",
        description:
            "Look up ETH and ERC-20 token balances and estimated USD values for a Base wallet address. Indexed ERC-20 discovery with independent native and token balance verification, bounded direct USDC pool prices, separate provider USD estimates, allocation and coverage. Up to 50 ERC-20 holdings and five price lookups; partial inventory, not a complete valuation or executable quote.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/portfolio",
        headers: { "X-LRS-Max-MicroUSD": "5000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.005 },
            label: "request",
        },
    },
});
