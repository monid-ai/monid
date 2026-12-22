import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "IPO S-1 Reality Audit",
        summary:
            "Audit pre-IPO S-1 readiness via StockAnalysis IPO, SimilarWeb & customer reviews ($0.85/call).",
        description:
            "Use before investing in an upcoming IPO or pre-IPO shares to verify IPO calendar and S-1 status vs live demand. Requires company_name and domain (optional ticker, sec_cik, g2_url, app_store_id). Fuses StockAnalysis IPO pricing, SEC S-1 dates, SimilarWeb visits, G2/App Store and Indeed into a readiness verdict. $0.85/call ($0 on errors). Not for post-IPO earnings models, prospectus drafting, or investment advice.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/ipo-s1-market-readiness-brief.json",
        categories: ["equities", "company-reviews", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/ipo-s1-market-readiness-brief",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.85 },
        },
    },
});
