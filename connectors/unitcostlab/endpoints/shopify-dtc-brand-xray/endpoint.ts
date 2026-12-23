import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Shopify DTC X-Ray",
        summary:
            "SimilarWeb × Meta/Google/TikTok ads × tech stack × Trustpilot × /products.json — $0.60/call.",
        description:
            "Use when running a full competitive X-ray on a Shopify or DTC ecommerce brand across traffic, ads, tech stack, catalog and Trustpilot. Requires domain (optional brand_name, country). Fuses SimilarWeb, Meta/Google/TikTok ads, domain tech-stack detection, Trustpilot and /products.json into a growth & risk X-ray. $0.60/call ($0 on errors). Not for B2B SaaS account attack briefs or Amazon ASIN FBA fee modeling.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/shopify-dtc-brand-xray.json",
        categories: ["facebook", "company-enrichment", "company-reviews"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/shopify-dtc-brand-xray",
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
