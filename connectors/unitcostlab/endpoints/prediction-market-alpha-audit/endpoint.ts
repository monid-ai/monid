import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Prediction Market Alpha",
        summary:
            "Polymarket × Kalshi spread, smart money & UMA rule-trap audit — $0.50/call ($0 on errors).",
        description:
            "Use before Polymarket or Kalshi trades to check cross-venue spread, smart-wallet flow and UMA rule traps. Requires market_slug, polymarket_condition_id, kalshi_market_ticker, category, or query. Fuses Surf pair spreads, smart money wallets, UMA oracle disputes, Gamma rule text and X chatter into an edge and risk verdict. $0.50/call ($0 on errors). Not for crypto spot token prices, sports betting lines, or trade execution.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/prediction-market-alpha-audit.json",
        categories: ["prediction-markets", "decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/prediction-market-alpha-audit",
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
