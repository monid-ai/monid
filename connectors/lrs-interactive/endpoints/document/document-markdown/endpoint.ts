import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Convert native PDF to Markdown",
        summary: "Convert native PDF to Markdown",
        description:
            "Convert PDF to Markdown for document research and retrieval pipelines. Extracts native PDF content from a public URL into page-level Markdown with heuristic headings, paragraphs, lists and simple tables, plus source fingerprint, provenance, metadata and explicit coverage notes. First 10 pages; no OCR or guaranteed reading order; no settlement without useful Markdown.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.003 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/document/markdown",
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
