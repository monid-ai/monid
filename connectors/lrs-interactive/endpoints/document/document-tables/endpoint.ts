import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract native PDF tables",
        summary: "Extract native PDF tables",
        description:
            "Extract tables from a public PDF URL for financial statements, reports and tabular data research. Returns native PDF table candidates as JSON rows and columns with source strings, page numbers, bounding boxes, document fingerprint and coverage notes. Ruled, aligned numeric and partially ruled layouts; first 10 pages, up to 20 tables. Heuristic, no OCR or guaranteed completeness; no settlement without a useful table.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.008 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/document/tables",
        headers: { "X-LRS-Max-MicroUSD": "8000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.008 },
            label: "request",
        },
    },
});
