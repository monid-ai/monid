import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "B2B Account Brief",
        summary:
            "Tech stack × Fundable funding × LinkedIn jobs × G2 ABM attack brief — $0.60/call ($0 on errors).",
        description:
            "Use before outbound enterprise sales or ABM pitches to map a target company tech stack, funding runway, hiring focus and buyer pain. Requires company domain (optional company_name and product_pitch_category). Fuses domain tech-stack detection, Fundable funding, LinkedIn headcount/jobs, G2 reviews and Ahrefs DR into a targeted attack brief. $0.60/call ($0 on errors). Not for KYB supplier sanctions screening or personal lead emails.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/b2b-account-attack-brief.json",
        categories: ["company-enrichment", "funding-data", "company-reviews"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/b2b-account-attack-brief",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.6 },
        },
    },
});
