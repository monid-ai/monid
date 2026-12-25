import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiScoreTokenQueryParams } from "./schema/inputs.ts";

/** GET /api/score-token: $0.01 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Score Token",
        summary:
            "Score a Base token from 0 to 100 with a recommendation and breakdown.",
        description:
            "Scores one Base chain token from 0 to 100 and returns the score, a BUY, WATCH, or SKIP recommendation, entry market cap, launchpad, smart money flag, peak multiplier, outcome, and a breakdown across liquidity, momentum, smart money, and safety.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["crypto-signals"],
        notes: [
            "$0.01 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/score-token" },
    input: { schema: { queryParams: zTrencheraiScoreTokenQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.01" USD; 402 accepts[0].amount
            // "10000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
