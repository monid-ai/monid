import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zZaptollTokenVerdictQueryParams } from "./schema/inputs.ts";

/**
 * GET /v1/crypto/token-verdict — $0.020 per successful call.
 *
 * Flat per-call price. The settled amount comes from ZapToll's own
 * credits_charged receipt (provider consolidate), so a free try or an
 * uncharged call settles at what ZapToll actually charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "ZapToll Token Verdict",
        summary: "Pre-trade risk grade (A to F) for a crypto token or wallet.",
        description:
            "Pre-trade risk grade from A to F for a Solana or EVM token or wallet, with a score, confidence, plain-language reasons and the individual checks (mint and freeze authority, transfer tax, liquidity, trading age, sells). Chains: solana, ethereum, base, bsc, arbitrum, polygon. A risk signal, not investment advice. For prices use zaptoll#crypto-quote.",
        docsUrl: "https://zaptoll.com/docs",
        categories: ["crypto-signals", "onchain-data"],
    },
    endpoint: "/token-verdict",
    request: { method: "GET", path: "/v1/crypto/token-verdict" },
    input: { schema: { queryParams: zZaptollTokenVerdictQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});
