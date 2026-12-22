import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Employer Offer Truth",
        summary:
            "Audit tech job offers vs Levels.fyi comp bands, H-1B LCA wages & morale ($0.45/call).",
        description:
            "Use before accepting or negotiating a tech job offer to audit Levels.fyi comp bands, H-1B wages and morale. Requires company_slug and company_name (optional offer_total_comp_usd, offer_base_usd). Fuses Levels.fyi bands, H-1B LCA wages, Indeed morale and LinkedIn hiring into an offer verdict and counter-offer. $0.45/call ($0 on errors). Not for background checks, payroll tax, or employment law.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/employer-offer-truth-audit.json",
        categories: ["jobs", "company-reviews", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/employer-offer-truth-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.45 },
        },
    },
});
