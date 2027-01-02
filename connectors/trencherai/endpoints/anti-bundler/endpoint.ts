import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiAntiBundlerQueryParams } from "./schema/inputs.ts";

/** GET /api/anti-bundler: $0.02 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Anti-Bundler",
        summary:
            "Bundler, cabal cluster, wash trading, and dev holdings check for one token.",
        description:
            "Checks one token on Base, BSC, or Solana for bundled launches and cabal clusters: fresh wallet share, cluster share, smart money share, same-block buyers, early buyers, top 10 holder share, and a wash trading flag, plus DexScreener market metrics and the dev wallet's current holdings. Returns a verdict with a risk level, a risk score, and a hard gate flag.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["onchain-data", "crypto-signals"],
        notes: [
            "$0.02 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/anti-bundler" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiAntiBundlerQueryParams.extend({
                chain: zTrencheraiAntiBundlerQueryParams.shape.chain.unwrap()
                    .default("base"),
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
