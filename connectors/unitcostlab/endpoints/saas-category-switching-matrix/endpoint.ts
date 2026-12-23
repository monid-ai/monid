import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "SaaS Switching Matrix",
        summary:
            "G2 catalog & alternatives × Capterra reviews × Reddit switching threads matrix — $0.55/call.",
        description:
            "Use when building a SaaS competitor switching matrix comparing G2 alternatives, Capterra cons and Reddit migration discussions. Requires product_name (optional g2_slug, capterra_product_id, capterra_slug). Fuses live G2 alternatives, Capterra buyer reviews and Reddit migration chatter into top challengers and churn drivers. $0.55/call ($0 on errors). Not for single-vendor contract negotiation or B2B agency Clutch audits.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/saas-category-switching-matrix.json",
        categories: ["company-reviews", "reddit"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/saas-category-switching-matrix",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.55 },
        },
    },
});
