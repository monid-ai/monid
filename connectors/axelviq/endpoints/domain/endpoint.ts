import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDomainQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Inspect Domain",
        summary:
            "Get DNS, email authentication and TLS certificate details in one lookup.",
        description:
            "Check a domain before connecting a sender or investigate a certificate expiry. Inspect each lookup status separately. A DNS error does not imply a missing record. RDAP is disabled.",
        docsUrl: "https://api.market/store/axelviq/domain-intelligence",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/domain" },
    input: { schema: { queryParams: zDomainQuery.required({ domain: true }) } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});
