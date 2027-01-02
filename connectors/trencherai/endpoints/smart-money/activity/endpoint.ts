import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiSmartMoneyActivityQueryParams } from "./schema/inputs.ts";

/** GET /api/smart-money/activity: $0.03 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Smart Money Activity",
        summary: "Recent smart money wallet activity on Base memecoins.",
        description:
            "Tracks smart money wallet movements on Base chain memecoins and returns recent activity items, each with symbol, address, score, launchpad, detection time, and signal such as ACCUMULATION. Filter the window with hours and cap the list with limit.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["onchain-data", "crypto-signals"],
        notes: [
            "$0.03 USDC per successful call, paid over x402 v2 on Base.",
        ],
    },
    request: { method: "GET", path: "/api/smart-money/activity" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiSmartMoneyActivityQueryParams.extend({
                hours: zTrencheraiSmartMoneyActivityQueryParams.shape.hours
                    .unwrap().default(24),
                limit: zTrencheraiSmartMoneyActivityQueryParams.shape.limit
                    .unwrap().default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.03" USD; 402 accepts[0].amount
            // "30000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.03 },
        },
    },
});
