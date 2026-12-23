import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "13D & Congress Flow",
        summary:
            "SEC 13D × Congress STOCK Act × Form 4 insider smart-money convergence — $0.75/call ($0 on errors).",
        description:
            "Use when detecting activist 13D stakes, US Congressional STOCK Act trades and Form 4 insider convergence on a US stock ticker. Requires a US stock ticker (optional hedge_fund_cik, chamber, date_range). Fuses SEC 13D activist filings, Congress trades, Form 4 insider flow and MarketBeat ratings into a smart-money convergence verdict. $0.75/call ($0 on errors). Not for investment advice, trade execution, or non-US exchange disclosures.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/hedge-fund-activist-13d-radar.json",
        categories: ["equities", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/hedge-fund-activist-13d-radar",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.75 },
        },
    },
});
