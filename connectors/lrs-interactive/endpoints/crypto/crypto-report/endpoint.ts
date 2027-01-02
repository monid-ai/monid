import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Base comprehensive token research report",
        summary: "Base comprehensive token research report",
        description:
            "Comprehensive Base token due diligence report combining price, contract risk observations, holder concentration and DEX liquidity/trading evidence at one pinned block. Includes cross-component consistency checks, consolidated findings and full component results. Bounded samples; not a safety rating or executable quote. All four components required.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["onchain-data"],
        notes: [
            "Fixed published Direct price: $0.01 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/crypto/report",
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
