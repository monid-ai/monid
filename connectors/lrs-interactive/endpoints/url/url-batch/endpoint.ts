import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Check up to five URLs in one request",
        summary: "Check up to five URLs in one request",
        description:
            "Batch URL verification and broken link checking for up to five supplied public URLs in one request. Returns reachability, HTTP status, redirect destinations and per-URL results for website availability checks and research source triage. Checks supplied URLs, not a site crawl.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/url/batch",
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
