import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Brand MAP & Leak Audit",
        summary:
            "Audit SKU prices, MAP undercuts and seller evidence across retail channels — $0.50/call.",
        description:
            "Use when auditing a brand SKU for MAP violations, unauthorized sellers, gray-market cuts and 1688 leaks. Requires brand_name, product_query and map_price_usd (optional asin, cn_wholesale_query). Reports SKU-matched undercuts across Amazon, Walmart, eBay and Google Shopping with seller evidence where available. $0.50/call ($0 on errors). For brand owners enforcing MAP policies only; not for USITC patent searches or trademark filings.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/brand-counterfeit-channel-leak.json",
        categories: ["amazon", "google-shopping", "1688"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/brand-counterfeit-channel-leak",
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
