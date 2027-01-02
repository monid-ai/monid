import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base token contract risk indicators",
        summary: "Base token contract risk indicators",
        description:
            "Base token risk analysis. Analyze Base ERC-20 token contract risk indicators for due diligence: token metadata and supply, bytecode hashes, reported owner/admin roles and pause status, ERC-1967, standard ERC-1167 and legacy ZeppelinOS proxy indicators. Returns evidence with block provenance, not a security audit or safety rating.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "Fixed published Direct price: $0.01 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/risk",
        headers: { "X-LRS-Max-MicroUSD": "10000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
            label: "request",
        },
    },
});
