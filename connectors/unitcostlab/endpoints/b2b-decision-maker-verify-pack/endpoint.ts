import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "B2B Reachability Pack",
        summary:
            "Hunter.io, Apollo and DNS reachability with optional activity or funding checks — $0.65/call.",
        description:
            "Use before B2B outbound sequences to verify corporate email patterns, decision makers, DNS MX/SPF/DMARC and funding. Requires root domain (optional company_name, department, linkedin_profile_url). Checks Hunter.io contacts, Apollo and DNS. LinkedIn profile activity or Fundable may supplement the result. $0.65/call ($0 on errors). Not for consumer emails, bulk scraping >10 contacts, or legal KYB sanctions.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/b2b-decision-maker-verify-pack.json",
        categories: ["company-enrichment", "people-enrichment"],
        notes: [
            "Requires root domain (optional company_name, department, linkedin_profile_url).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/b2b-decision-maker-verify-pack",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R41 report",
            consumes: { credit: "default", amount: 0.65 },
        },
    },
});
