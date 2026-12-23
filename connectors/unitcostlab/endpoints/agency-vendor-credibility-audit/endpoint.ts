import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Agency Credibility Audit",
        summary:
            "Verify B2B agencies via Clutch vs Trustpilot, Ahrefs DR & RDAP domain age ($0.50/call).",
        description:
            "Use before signing a dev-shop or marketing agency retainer to cross-check Clutch vs Trustpilot and domain age. Requires clutch_slug and domain (optional linkedin_url, quoted_hourly_rate_usd). Fuses Clutch reviews, Trustpilot summary, Ahrefs DR and RDAP age into divergence flags and a vendor verdict. $0.50/call ($0 on errors). Not for SaaS renewals, factory audits, or contract law.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/agency-vendor-credibility-audit.json",
        categories: ["company-reviews", "company-enrichment"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/agency-vendor-credibility-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});
