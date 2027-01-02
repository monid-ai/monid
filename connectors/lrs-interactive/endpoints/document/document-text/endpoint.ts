import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract native PDF text",
        summary: "Extract native PDF text",
        description:
            "PDF to text. Extract text from a public PDF URL for document research, report reading and indexing. Returns native PDF text page by page, document metadata, SHA256 fingerprint, source provenance and explicit partial coverage. Up to 8 MiB and 50 pages. No OCR or guaranteed reading order; no settlement without useful native text.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/document/text",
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
