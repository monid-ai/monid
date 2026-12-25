import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zDomainCheckBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/domain-check (flat $0.009 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/domain-check, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Domain Check",
        summary:
            "Check a domain's registration, DNS and email security in one call.",
        description:
            "Check one domain in one call. Registration comes from RDAP: " +
            "registered or likely available, registrar, created and expiry dates, " +
            "status and nameservers, with a DNS fallback for TLDs without RDAP. " +
            "DNS covers A, NS, MX, CAA and DNSSEC. Email security covers SPF, " +
            "DMARC policy and DKIM on common selectors, with a 0 to 100 score, a " +
            "grade and findings. One domain per call. Will not: list a domain's " +
            "subdomains or read its web content; use agentsvc#web-scrape for " +
            "content.",
        docsUrl: "https://agentsvc.io/services/domain-check.md",
        categories: ["domain-data"],
        notes: ["$0.009 per call. A failed call is not charged."],
    },
    endpoint: "/domain-check",
    request: { method: "POST", path: "/api/v1/proxy/domain-check" },
    input: { schema: { body: zDomainCheckBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.009 },
        },
    },
});
