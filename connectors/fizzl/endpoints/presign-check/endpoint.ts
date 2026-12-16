import { defineEndpoint } from "@shared/core";
import { zPresignCheckBody } from "./schema/inputs.ts";

/**
 * presign-guard check — `POST https://presign-guard.fizzl.eu/v1/check`.
 *
 * $0.01 per check: falls back to the provider's PER_CALL model.
 */
export default defineEndpoint({
    meta: {
        displayName: "presign-guard Pre-Sign Check",
        summary:
            "Check a transaction, token approval or signature before an agent signs it: green, orange or red.",
        description: "Call this right before an agent or wallet signs. " +
            "presign-guard reads what would be signed and says in plain " +
            "codes what it can move and to whom: unlimited or risky token " +
            "approvals, Permit and Permit2 signatures, drainer contracts, " +
            "EIP-7702 delegations, x402 EIP-3009 payments (amount and " +
            "payee against the 402 the agent is paying), sanctioned " +
            "addresses, look-alike origins, and Solana, XRP Ledger, " +
            "Algorand, Stellar and NEAR transactions. With from on an EVM " +
            "transaction it simulates the balance changes. Returns verdict " +
            "(green, orange or red), reasons with codes and severities, and " +
            "a signed receipt. Red means do not sign; orange means ask the " +
            "owner.",
        docsUrl: "https://presign-guard.fizzl.eu/openapi.json",
        categories: ["agent-payment-safety", "onchain-data"],
        notes: [
            "$0.01 per check. Errors are free.",
            "Required fields per type: approval needs chainId, token, " +
            "spender and amount; transaction needs chainId, to and data " +
            "(from adds a simulation); signature needs chainId and " +
            "typedData; authorization needs chainId and address; message " +
            "needs message; solana and stellar need transaction; xrpl " +
            "needs tx; algorand needs transaction or transactions; near " +
            "needs transaction, tx, transactions or nep413. A missing one " +
            "answers 400 naming it.",
        ],
    },
    endpoint: "/presign/check",
    request: {
        method: "POST",
        path: "/v1/check",
        baseUrl: "https://presign-guard.fizzl.eu",
    },
    input: { schema: { body: zPresignCheckBody } },
});
