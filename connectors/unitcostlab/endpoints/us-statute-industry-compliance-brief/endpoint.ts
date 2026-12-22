import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Statute & Recall Brief",
        summary:
            "US statutes × Exa regulatory search × CPSC/openFDA recalls — $0.55/call ($0 on errors).",
        description:
            "Use when verifying US statute/CFR citations alongside live CPSC/FDA recalls and enforcement alerts. Requires product_or_topic (citations auto-inferred if omitted; optional citations, state, agency_focus). Fuses US statutory text, Exa regulatory guidance and CPSC/openFDA recall APIs into a cited compliance brief. $0.55/call ($0 on errors). Not for formal legal representation, non-US statutory codes, or patent prior-art searches.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/us-statute-industry-compliance-brief.json",
        categories: ["legal-research", "government-data"],
        notes: [
            "Requires 1–4 Bluebook citations and product_or_topic (optional state, agency_focus).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/us-statute-industry-compliance-brief",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R42 report",
            consumes: { credit: "default", amount: 0.55 },
        },
    },
});
