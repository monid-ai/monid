import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Douyin→TikTok Arbitrage",
        summary:
            "Douyin Live SKUs × 1688 FOB × Google Trends × TikTok Shop arbitrage audit — $0.55/call.",
        description:
            "Use when spotting China Douyin live-stream breakouts (抖音直播/1688选品) for TikTok Shop with 1688 FOB and US velocity. Requires cn_keyword and en_keyword (optional target_us_retail_usd, target_country, tiktok_creator_handle). Fuses live Douyin live SKUs, 1688 factory medians, Google Trends slope and creator reach into an arbitrage verdict. $0.55/call ($0 on errors). Not for Amazon ASIN FBA fee calculation or Xiaohongshu seeding audits.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/douyin-live-trend-to-tiktok-shop.json",
        categories: ["tiktok-shop", "1688", "tiktok"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/douyin-live-trend-to-tiktok-shop",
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
