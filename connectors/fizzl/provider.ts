import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Fizzl (fizzl.eu) — safety checks and market signals for AI agents that
 * pay and sign: x402 Doctor (is this paid API safe to pay?), presign-guard
 * (is this transaction, approval, signature or token safe?) and Ichimoku
 * Signal (is a coin bullish or bearish right now?).
 *
 * Every endpoint is also sold per call over x402 without an account; for a
 * marketplace that bills its own buyers, each service accepts one partner
 * key in `X-API-Key` (or `Authorization: Bearer`) instead of a payment and
 * Fizzl invoices the marketplace per call at the listed price. A wrong key
 * is a 401, never a free call.
 *
 * NO provider baseUrl: each service runs on its own host
 * (x402-doctor.fizzl.eu, presign-guard.fizzl.eu, ichimoku-signal.fizzl.eu),
 * so every endpoint declares its own `request.baseUrl` (tinyfish posture).
 *
 * Billing: the published prices are in US dollars, so the pool is USD
 * (exa / keenable posture). Flat per call; each endpoint pins its own price.
 */
export default defineProvider({
    name: "fizzl",
    meta: {
        displayName: "Fizzl",
        summary:
            "Check a paid API, a transaction or a token before an agent pays or signs, plus Ichimoku Cloud signals.",
        description: "Safety checks for AI agents that hold money. " +
            "x402 Doctor checks a paid x402 API the way a paying agent " +
            "would (402 challenge, price, networks, payout address, " +
            "OFAC screen, its record in a daily index of 60,000+ paid " +
            "endpoints) and answers go, caution or no_go before the agent " +
            "pays. presign-guard reads a transaction, token approval or " +
            "signature on EVM chains, Solana, the XRP Ledger, Algorand, " +
            "Stellar or NEAR and answers green, orange or red with the " +
            "reasons, before the agent signs; its token check grades a " +
            "token before an agent buys it. Ichimoku Signal returns the " +
            "Ichimoku Cloud signal, levels and trend for a crypto pair. " +
            "Every paid answer carries a signed receipt.",
        homepageUrl: "https://fizzl.eu",
        docsUrl: "https://fizzl.eu/llms.txt",
        categories: ["agent-payment-safety", "crypto-signals"],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});
