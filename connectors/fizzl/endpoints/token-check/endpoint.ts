import { defineEndpoint } from "@shared/core";
import { zTokenCheckQueryParams } from "./schema/inputs.ts";

/**
 * presign-guard token check — `GET https://presign-guard.fizzl.eu/v1/token`.
 *
 * $0.01 per check: falls back to the provider's PER_CALL model.
 */
export default defineEndpoint({
    meta: {
        displayName: "presign-guard Token Check",
        summary:
            "Check a token before an agent buys, holds or accepts it: SAFE to AVOID, with reasons.",
        description: "Grades a token on Solana, EVM chains or the XRP " +
            "Ledger before an agent buys it or accepts it as payment: " +
            "honeypot and sell tax, mint and freeze authority, issuer " +
            "controls (pause, blacklist, permissioned tokens), holder " +
            "concentration, liquidity and age. Returns verdict (green, " +
            "orange, red), grade, a one-line summary, reasons with codes, " +
            "market data (price, liquidity, market cap, 24h volume, age) " +
            "and a signed receipt.",
        docsUrl: "https://presign-guard.fizzl.eu/openapi.json",
        categories: ["agent-payment-safety", "token-prices"],
        notes: ["$0.01 per check. Errors are free."],
    },
    endpoint: "/presign/token",
    request: {
        method: "GET",
        path: "/v1/token",
        baseUrl: "https://presign-guard.fizzl.eu",
    },
    input: { schema: { queryParams: zTokenCheckQueryParams } },
});
