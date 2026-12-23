import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "CN-to-Global Arbitrage",
        summary:
            "Xiaohongshu × Douyin × 1688 vs overseas retail arbitrage multiple — $0.50/call ($0 on errors).",
        description:
            "Use when scouting viral China products (小红书/抖音/1688跨境选品) for overseas supply gaps and retail-to-factory multiples. Requires cn_keyword (Chinese term) and en_keyword (English term). Fuses Xiaohongshu, Douyin, 1688 factory quotes and Amazon/Walmart overseas medians into a price multiple. $0.50/call ($0 on errors). Not for single-listing landed-cost audits or domestic spread checks.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/cn-to-global-product-arbitrage.json",
        categories: ["1688", "tiktok-shop", "amazon"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/cn-to-global-product-arbitrage",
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
