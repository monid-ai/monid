import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base liquidity and trading analysis",
        summary: "Base liquidity and trading analysis",
        description:
            "Analyze Base token liquidity and recent DEX swap activity across up to three eligible direct USDC pools. Returns token balances, estimated pool asset values and distribution, 120/900-block swap counts, gross and directional USDC flows, coverage and block provenance. Sampled pools only; not executable depth or market-wide trading volume.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/liquidity",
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
