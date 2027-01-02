import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiPingQueryParams } from "./schema/inputs.ts";

/** GET /api/ping: $0.001 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Ping",
        summary:
            "Paid connectivity and wallet test for the x402 v2 payment flow.",
        description:
            "A minimal paid call that returns deterministic service health: service name, settlement network, timestamp, and the counts of paid and free endpoints. Use it to verify that an x402 client can pay and settle a call on Base before wiring the other endpoints.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "$0.001 USDC per successful call, paid over x402 v2 on Base.",
            "Takes no query parameters.",
        ],
    },
    request: { method: "GET", path: "/api/ping" },
    input: { schema: { queryParams: zTrencheraiPingQueryParams } },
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
