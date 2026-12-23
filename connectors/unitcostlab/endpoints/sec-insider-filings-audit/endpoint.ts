import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R08 SEC Insider Filings",
        summary:
            "Check 90-day insider trades against EDGAR filings and Reddit by ticker or CIK ($0.25/call).",
        description:
            "Use when checking US executives or directors Form 4 buying and selling against SEC EDGAR 8-K, 10-Q and 10-K filings. Supply one ticker or SEC CIK. Returns 90-day net buying/selling USD, insider clusters, EDGAR filing links and Reddit sentiment divergence. $0.25/call ($0 on errors). No investment advice, RSU coverage or 10b5-1 classification.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/sec-insider-filings-audit.json",
        categories: ["equities", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/sec-insider-filings-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.25 },
        },
    },
});
