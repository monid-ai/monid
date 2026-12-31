import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Website Technology Signals from Headers and HTML",
        summary: "Website Technology Signals from Headers and HTML",
        description:
            "Website technology detection. Find visible server, framework and generator hints on a public company homepage. Returns selected HTTPS response headers and generator metadata with the source URL. Static HTML only, with no browser rendering or verified technology inventory.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.004 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/technology",
        headers: { "X-LRS-Max-MicroUSD": "4000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.004 },
            label: "request",
        },
    },
});
