import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "VC Dry Powder Radar",
        summary:
            "Fresh VC funds × Fundable × Surf × YC × SEC Form D dry powder & thesis radar — $0.75/call.",
        description:
            "Use before pitching VCs to identify funds with freshly closed dry powder, verify lead-deal pace and check sector thesis alignment. Requires investor_name (optional stage, industry, country, closed_since). Returns fresh fund closes, SEC Form D filings, lead-deal pace, sector thesis fit and pitch-readiness verdict. $0.75/call ($0 on errors). Not for evaluating an individual startup target or auditing public-market hedge fund 13F/13D filings.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/vc-fund-dry-powder-thesis-radar.json",
        categories: ["funding-data", "company-enrichment"],
        notes: [
            "Requires investor_name (optional stage, industry, country, closed_since).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/vc-fund-dry-powder-thesis-radar",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R45 report",
            consumes: { credit: "default", amount: 0.75 },
        },
    },
});
