import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "RDAP Domain Registration and Expiry",
        summary: "RDAP Domain Registration and Expiry",
        description:
            "RDAP domain lookup. Look up registry registration, expiration and update events, domain statuses and nameservers. Useful for checking domain age and renewal dates. Supports registrable domains under .com, .net and .org. Registrant contacts are omitted.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.004 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/rdap",
        headers: { "X-LRS-Max-MicroUSD": "4000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.004 },
            label: "request",
        },
    },
});
