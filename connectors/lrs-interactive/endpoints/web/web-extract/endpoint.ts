import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract static HTML as Markdown",
        summary: "Extract static HTML as Markdown",
        description:
            "Web scraping. Convert a public webpage to clean Markdown for article reading, documentation extraction, web research and retrieval pipelines. Returns extracted static HTML content, page metadata, source URL, redirects and truncation indicators. Static pages only; no JavaScript rendering.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.002 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/web/extract",
        headers: { "X-LRS-Max-MicroUSD": "2000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.002 },
            label: "request",
        },
    },
});
