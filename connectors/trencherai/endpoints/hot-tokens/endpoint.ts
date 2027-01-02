import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiHotTokensQueryParams } from "./schema/inputs.ts";

/** GET /api/hot-tokens: $0.005 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Hot Tokens",
        summary:
            "Top scoring Base tokens right now, filtered by score and time window.",
        description:
            "Returns the top scoring Base chain tokens in a time window, each with symbol, address, score, recommendation, launchpad, smart money flag, alert time, and market cap. Filter with min_score and hours, and cap the list with limit.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["crypto-signals"],
        notes: [
            "$0.005 USDC per successful call, paid over x402 v2 on Base.",
        ],
    },
    request: { method: "GET", path: "/api/hot-tokens" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiHotTokensQueryParams.extend({
                limit: zTrencheraiHotTokensQueryParams.shape.limit.unwrap()
                    .default(10),
                min_score: zTrencheraiHotTokensQueryParams.shape.min_score
                    .unwrap().default(60),
                hours: zTrencheraiHotTokensQueryParams.shape.hours.unwrap()
                    .default(24),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.005" USD; 402 accepts[0].amount
            // "5000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
