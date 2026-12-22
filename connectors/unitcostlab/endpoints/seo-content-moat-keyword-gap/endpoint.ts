import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "AI-Resistant SEO Gaps",
        summary:
            "Ahrefs Keywords × Domain Rating × Google AI Overview × Trends SEO gap audit — $0.55/call.",
        description:
            "Use when prioritizing SEO keywords that a domain can actually rank for without being cannibalized by Google AI Overviews. Requires domain and 1–3 keywords (optional country). Fuses Ahrefs keyword volume/KD/CPC, Domain Rating, Google AI Overview and Trends into a winnable keyword blueprint. $0.55/call ($0 on errors). Not for multi-model brand Share-of-Voice or expired-domain PBN acquisition checks.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/seo-content-moat-keyword-gap.json",
        categories: ["seo", "ai-search"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/seo-content-moat-keyword-gap",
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
