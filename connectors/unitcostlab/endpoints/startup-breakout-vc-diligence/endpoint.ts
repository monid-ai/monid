import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Startup Breakout VC Pack",
        summary:
            "Breakout signals × Y Combinator × Wellfound × Fundable VC diligence — $0.75/call ($0 on errors).",
        description:
            "Use when screening early-stage startups for VC diligence to fuse breakout growth signals, YC/Wellfound and traffic. Requires domain and company_name (optional yc_slug, wellfound_slug). Joins startup breakout percentiles, YC/Wellfound metadata, Fundable funding and SimilarWeb traffic into a 0-100 score. $0.75/call ($0 on errors). Not for public-equity SEC filings, cap-table audits, or background checks.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/startup-breakout-vc-diligence.json",
        categories: ["funding-data", "company-enrichment", "company-news"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/startup-breakout-vc-diligence",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.75 },
        },
    },
});
