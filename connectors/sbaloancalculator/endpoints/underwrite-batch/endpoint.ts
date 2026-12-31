import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSbaUnderwriteBatchBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/underwrite-batch — $0.005 USD flat per call (up to 25 scenarios).
 * Paid over x402 v2 (Base USDC) or Stripe MPP; no API key required.
 */
export default defineEndpoint({
    meta: {
        displayName: "SBA 7(a) & 504 Batch Underwriting Engine",
        summary:
            "Underwrite 1 to 25 SBA 7(a) and SBA 504 loan scenarios with FY 2027 fees, DSCR, and +100bps stress ($0.005/call).",
        description: "Deterministic batch underwriting for 1 to 25 SBA 7(a) " +
            "and SBA 504 commercial loan scenarios in a single API call. " +
            "Returns exact monthly payments, FY 2027 SBA Information Notice " +
            "5000-881797 upfront guarantee fees and 0% waivers, 50-40-10 " +
            "CDC debenture capital stacks (Dec 2026 effective rates), 1.15x " +
            "SOP / 1.25x PLP DSCR pass/fail checks, and +100bps rate stress " +
            "sensitivity. Flat $0.005 USD per batch call via x402 v2 (USDC " +
            "on Base, eip155:8453) or Stripe MPP; invalid payloads fail with " +
            "HTTP 400 before any payment challenge. For free discovery of " +
            "SBA guides and calculators, call sbaloancalculator#agent-search.",
        docsUrl: "https://sbaloancalculator.org/.well-known/x402.json",
        categories: ["commercial-lending"],
    },
    endpoint: "/v1/underwrite-batch",
    request: {
        method: "POST",
        path: "/api/v1/underwrite-batch",
    },
    input: {
        schema: {
            body: zSbaUnderwriteBatchBody,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "batch call (up to 25 scenarios)",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});
