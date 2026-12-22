import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Equity Alt-Data Radar",
        summary:
            "Wall Street ratings vs Form 4 insiders, traffic, hiring & sentiment — $0.99/call ($0 on errors).",
        description:
            "Use before earnings or equity trades to measure divergence between Wall Street ratings and live insider, traffic, hiring and social alt-data. Requires US stock ticker (plus optional domain, company_name and exchange). Fuses StockAnalysis, Nasdaq, MarketBeat, Finviz, SEC Form 4, Similarweb, LinkedIn and Reddit/X into a divergence score. $0.99/call ($0 on errors). Not investment advice or real-time tick quotes; built for Wall Street consensus vs multi-source alt-data.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/us-equity-altdata-divergence.json",
        categories: ["equities", "company-reviews"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/us-equity-altdata-divergence",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.99 },
        },
    },
});
