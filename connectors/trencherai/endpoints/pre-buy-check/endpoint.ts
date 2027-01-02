import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiPreBuyCheckQueryParams } from "./schema/inputs.ts";

/** GET /api/pre-buy-check: $0.02 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Pre-Buy Check",
        summary:
            "All-in-one pre-buy safety check with a PASS, WARN, or FAIL verdict.",
        description:
            "Runs anti-bundler and cabal detection, dev holdings, token score, and thesis and news matching for one token, then returns a single PASS, WARN, or FAIL verdict with the reasons behind it. Covers Base, BSC, and Solana. Thresholds are configurable: maxInsiderPct sets the insider, bundler, or dev supply share that triggers FAIL, minScore sets the score needed for PASS, and checks selects which modules run.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["crypto-signals", "onchain-data"],
        notes: [
            "$0.02 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/pre-buy-check" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiPreBuyCheckQueryParams.extend({
                chain: zTrencheraiPreBuyCheckQueryParams.shape.chain.unwrap()
                    .default("base"),
                maxInsiderPct: zTrencheraiPreBuyCheckQueryParams.shape
                    .maxInsiderPct.unwrap().default(25),
                minScore: zTrencheraiPreBuyCheckQueryParams.shape.minScore
                    .unwrap().default(65),
                checks: zTrencheraiPreBuyCheckQueryParams.shape.checks.unwrap()
                    .default("anti-bundler,score,thesis"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.02" USD; 402 accepts[0].amount
            // "20000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});
