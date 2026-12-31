import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Web Search",
        summary: "Web Search",
        description:
            "Web search. One Mojeek query returns up to 40 ranked URLs, titles, snippets and available timestamps. Country and language boost ranking. Query and preferences go to Mojeek. Avoid sensitive data. Mojeek may retain queries up to 90 days. LRS stores results for recovery. Results are untrusted. Publisher rights apply. Do not build a search index.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["web-search"],
        notes: [
            "Fixed published Direct price: $0.01 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/search/web",
        headers: { "X-LRS-Max-MicroUSD": "10000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.01 },
            label: "request",
        },
    },
});
