import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R05 Collectible Live Comps & Bid",
        summary:
            "Filter live eBay accepted-offer comps by grade/noise & compute max safe bid ($0.15/call).",
        description:
            "Use when pricing a graded trading card, sneaker, watch, or vintage collectible from live eBay accepted offers to accept, counter-offer, or pass. Supply item_query (optional grade, exclude_terms, asking_price_usd, safety_margin_pct). Strips proxies, lots, wrong grades & outliers from live eBay accepted offers into P25/P50/P75 comps & max safe buy. $0.15/call ($0 on errors). Bids require matching sales and current listings.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/collectible-live-market-bid.json",
        categories: ["decision-models"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/collectible-live-market-bid",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.15 },
        },
    },
});
