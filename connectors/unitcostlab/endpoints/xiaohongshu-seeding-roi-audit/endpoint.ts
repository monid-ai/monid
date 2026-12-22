import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Xiaohongshu Seeding ROI",
        summary:
            "Xiaohongshu notes × store SKU & reviews × Taobao price-band ROI audit — $0.45/call.",
        description:
            "Use when auditing Xiaohongshu seeding ROI (小红书种草/淘宝比价), store buyer reviews and Taobao/Tmall price-band leakage. Requires Chinese keyword (optional 24-char Xiaohongshu product_id, tmall_only). Returns seeding ratio, store review pain points, Taobao/Tmall price-band leakage and ROI verdict. $0.45/call ($0 on errors). Not for US TikTok Shop arbitrage or Amazon FBA landed-cost modeling.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/xiaohongshu-seeding-roi-audit.json",
        categories: ["1688", "influencers", "decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/xiaohongshu-seeding-roi-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.45 },
        },
    },
});
