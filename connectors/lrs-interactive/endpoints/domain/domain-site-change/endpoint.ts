import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Detect Homepage Content Changes by Fingerprint",
        summary: "Detect Homepage Content Changes by Fingerprint",
        description:
            "Website monitoring and website change detection. Capture a fingerprint of a public homepage or compare it with one from an earlier request. Useful for monitoring public vendor pages. Returns whether normalized static content changed. The first check returns no change verdict. No stored history, visual diff or JavaScript rendering.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.003 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/site-change",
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
