import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Domain DNS Records: A, AAAA, MX and NS",
        summary: "Domain DNS Records: A, AAAA, MX and NS",
        description:
            "DNS lookup. Look up address, mail exchanger and nameserver records for a public domain in one request. Each record type reports its status, results and truncation. Useful for checking mail routing and domain configuration. A missing domain can return an NXDOMAIN observation.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.003 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/dns",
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
