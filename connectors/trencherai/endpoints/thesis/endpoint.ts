import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiThesisQueryParams } from "./schema/inputs.ts";

/** GET /api/thesis: $0.01 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Token Thesis",
        summary:
            "Token theses, breaking news matches, and OG versus copycat launcher check.",
        description:
            "Returns thesis intelligence for tokens on Base, BSC, or Solana, matches live breaking crypto news to the narrative, and checks whether a token is the original launcher or a copycat. With an address it runs in token mode; without one it returns a feed of recent theses.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["crypto-signals"],
        notes: [
            "$0.01 USDC per successful call, paid over x402 v2 on Base.",
        ],
    },
    request: { method: "GET", path: "/api/thesis" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiThesisQueryParams.extend({
                chain: zTrencheraiThesisQueryParams.shape.chain.unwrap()
                    .default("base"),
                limit: zTrencheraiThesisQueryParams.shape.limit.unwrap()
                    .default(20),
                news_hours: zTrencheraiThesisQueryParams.shape.news_hours
                    .unwrap().default(24),
            }),
        },
    },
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
