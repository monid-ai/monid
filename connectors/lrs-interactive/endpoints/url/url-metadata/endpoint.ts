import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Extract page-declared HTML metadata",
        summary: "Extract page-declared HTML metadata",
        description:
            "Extract webpage metadata for article research and citation preparation: page-declared title, description, author, publication date, site name and canonical URL when available. Includes HTTP reachability, status and redirect provenance. Publisher-declared fields are not independently verified.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.002 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/url/metadata",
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
