import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Company Profile from Its Public Website",
        summary: "Company Profile from Its Public Website",
        description:
            "Company website profile and enrichment. Enrich a company domain with the homepage title, description, site name, canonical URL and structured organization names when present. Useful for reviewing leads or suppliers. Fields are site-declared and may be missing. No personal contacts or registry identity verification.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.005 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/company-site",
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
