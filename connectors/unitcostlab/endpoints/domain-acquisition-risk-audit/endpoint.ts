import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Domain Acquisition Risk",
        summary:
            "Audit expired/auction domains via Ahrefs DR, anchors, Wayback & Google index ($0.50/call).",
        description:
            "Use before buying an expired, auction or brand domain to detect SEO penalties, PBN link decay, spam anchors and Wayback history gaps. Requires target domain (optional asking_price_usd and include_anchors). Fuses Ahrefs DR, live-vs-all-time backlinks, top-5 anchors, Google indexation, Similarweb traffic and Wayback history into a risk verdict. $0.50/call ($0 on errors). Not for brand AI search citation audits or company KYB checks.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/domain-acquisition-risk-audit.json",
        categories: ["seo", "decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/domain-acquisition-risk-audit",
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
