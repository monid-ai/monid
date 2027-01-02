import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract Markdown from up to five webpages",
        summary: "Extract Markdown from up to five webpages",
        description:
            "Convert multiple public webpages to Markdown in one request. Accepts one to five URLs and extracts static HTML with page metadata, ordered per-page results and errors under shared time and size limits. Fixed price when at least one page yields content; no settlement if all fail. No JavaScript rendering.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/web/batch",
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
