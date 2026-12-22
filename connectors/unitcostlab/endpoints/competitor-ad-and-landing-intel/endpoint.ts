import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R03 Competitor Ads & Landing Audit",
        summary:
            "Pull live Meta/Google/TikTok ads, rank hooks & verify landing-page offer drift ($0.20/call).",
        description:
            "Use when auditing a competitor’s live Meta, Google, or TikTok ads, ranking long-running creatives, and checking landing-page price, promo, or stock drift. Supply brand_or_domain (optional country, platforms, verify_landing_pages). Returns the current ad inventory, creative age, common hooks and verified landing-page mismatches. $0.20/call ($0 on errors). One snapshot cannot prove spend growth. HTTP 503 costs $0.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/competitor-ad-and-landing-intel.json",
        categories: ["facebook", "tiktok"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/competitor-ad-and-landing-intel",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});
