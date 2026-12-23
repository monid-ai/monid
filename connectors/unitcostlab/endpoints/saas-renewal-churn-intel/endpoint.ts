import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R07 SaaS Renewal",
        summary:
            "Check G2, vendor pricing, traffic and service signals before SaaS renewal ($0.25/call).",
        description:
            "Use before a SaaS subscription renewal to assess churn risk, customer sentiment, public pricing and negotiation leverage. Supply the vendor domain. Checks G2 sentiment, Similarweb traffic, LinkedIn hiring, Reddit and vendor status for renewal talking points. $0.25/call ($0 on errors). No measured churn rate, guaranteed savings or security clearance.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/saas-renewal-churn-intel.json",
        categories: ["company-reviews"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/saas-renewal-churn-intel",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.25 },
        },
    },
});
