import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Company Domain Report: DNS, RDAP and Website",
        summary: "Company Domain Report: DNS, RDAP and Website",
        description:
            "Domain intelligence and domain research. Research a public company domain in one request using DNS, registry events and homepage profile and technology signals. Useful for lead qualification or supplier due diligence. Each source includes its own status. Unsupported or unavailable sources may leave a partial report.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.009 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/domain/report",
        headers: { "X-LRS-Max-MicroUSD": "9000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.009 },
            label: "request",
        },
    },
});
