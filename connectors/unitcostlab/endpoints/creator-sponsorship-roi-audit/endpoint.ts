import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Creator Sponsorship ROI",
        summary:
            "TikTok view dispersion, reach & Shop sales fair-CPM audit — $0.40/call ($0 on errors).",
        description:
            "Use when vetting a TikTok creator before a paid brand sponsorship or affiliate deal for real views, engagement fraud and fair CPM. Requires creator handle (optional quoted_fee_usd, country, benchmark_cpm_usd). Fuses TikTok profile stats, video view dispersion, cross-platform reach and TikTok Shop sales into a fair-rate band and fraud flags. $0.40/call ($0 on errors). Not for paid ad libraries or B2B company due diligence.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/creator-sponsorship-roi-audit.json",
        categories: ["influencers", "youtube", "tiktok"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/creator-sponsorship-roi-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.4 },
        },
    },
});
