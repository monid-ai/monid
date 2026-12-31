import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base token holder concentration",
        summary: "Base token holder concentration",
        description:
            "Analyze Base ERC-20 token holder concentration and supply distribution. Up to 20 indexed holder candidates with independently checked on-chain balances and total supply, top 1/5/10/20 sample shares, holder code presence, coverage and block provenance. Address concentration, not beneficial ownership or guaranteed global ranking.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/holders",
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
