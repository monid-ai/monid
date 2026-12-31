import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract static HTML hyperlinks",
        summary: "Extract static HTML hyperlinks",
        description:
            "Extract links from a public webpage for research source discovery and link inventories. Returns deduplicated HTML hyperlinks, resolved URLs, anchor text, rel attributes, same-host classification and truncation indicators. No crawling or destination verification.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.001 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/web/links",
        headers: { "X-LRS-Max-MicroUSD": "1000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.001 },
            label: "request",
        },
    },
});
