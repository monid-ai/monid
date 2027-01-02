import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract structured static HTML data",
        summary: "Extract structured static HTML data",
        description:
            "Structured data extraction. Extract structured data from a website: HTML tables with cell spans, JSON-LD and Schema.org declarations, and Open Graph metadata from public static HTML. Structured JSON with source provenance and truncation indicators for data collection and research. No JavaScript rendering.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.003 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/web/structured",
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
