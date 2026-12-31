import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Check URL reachability and redirects",
        summary: "Check URL reachability and redirects",
        description:
            "Check whether a public citation link is broken and where it redirects. Returns reachability, exact HTTP status, final URL after redirects, redirect chain, content type, elapsed time and errors for one public URL. Validates accessibility, not factual accuracy or phishing risk.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "Fixed published Direct price: $0.002 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/url/verify",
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
