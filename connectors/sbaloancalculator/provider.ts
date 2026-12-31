import { defineProvider } from "@shared/core";
import { z } from "zod";

/**
 * SBALoanCalculator.org (sbaloancalculator.org): deterministic FY 2027 SBA 7(a)
 * and SBA 504 commercial loan underwriting engine grounded in Dec 2026 WSJ
 * Prime (7.25%), SOP 50 10 8.1 spread caps, SBA Information Notice 5000-881797
 * upfront guarantee fees and 0% waivers, and Dec 2026 CDC 504 debenture
 * effective rates (6.66% 25-yr, 6.65% 20-yr, 6.58% 10-yr).
 *
 * PAYMENT: `POST /api/v1/underwrite-batch` is paid per call ($0.005 USD for up
 * to 25 scenarios) over x402 v2 (scheme `exact`, USDC on Base `eip155:8453`,
 * `PAYMENT-REQUIRED` / `PAYMENT-SIGNATURE` / `PAYMENT-RESPONSE`) or Stripe MPP
 * (`WWW-Authenticate: Payment` / `Authorization: Payment` / `Payment-Receipt`).
 * There is no API key and no account: the credential shape is empty and
 * `auth.inject` adds nothing. `GET /api/agent-search` is free.
 *
 * BILLING: pool is US dollars (`default`). Invalid payloads return HTTP 400
 * BEFORE any payment challenge; unpaid requests return HTTP 402 at zero usage.
 * Discovery: https://sbaloancalculator.org/.well-known/x402.json
 */
export default defineProvider({
    name: "sbaloancalculator",
    meta: {
        displayName: "SBALoanCalculator.org",
        summary:
            "Deterministic FY 2027 SBA 7(a) & 504 batch underwriting engine ($0.005/call) plus free guide search.",
        description: "Deterministic FY 2027 SBA 7(a) and SBA 504 commercial " +
            "loan underwriting grounded in Dec 2026 WSJ Prime (7.25%), SOP " +
            "50 10 8.1 spread caps, SBA Information Notice 5000-881797 " +
            "guarantee fees and 0% waivers, and Dec 2026 CDC 504 debenture " +
            "effective rates. Underwrite 1 to 25 loan scenarios in one batch " +
            "call for $0.005 USD over x402 v2 (Base USDC) or Stripe MPP, or " +
            "search calculators and statutory fee guides for free.",
        homepageUrl: "https://sbaloancalculator.org",
        docsUrl: "https://sbaloancalculator.org/llms.txt",
        categories: ["commercial-lending", "web-search"],
        notes: [
            "No API key required: paid batch calls use x402 v2 (USDC on " +
            "Base, eip155:8453) or Stripe MPP; discovery search is free.",
            "Payload validation runs before charging: HTTP 400 and unpaid " +
            "HTTP 402 responses settle at zero usage.",
            "For free single-scenario underwriting, see the Streamable HTTP " +
            "MCP server at https://sbaloancalculator.org/mcp.",
        ],
    },
    auth: {
        credentials: z.object({}),
        inject: ({ data }) => data.request,
    },
    request: {
        baseUrl: "https://sbaloancalculator.org",
        headers: { Accept: "application/json" },
    },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: { credits: { default: { label: "US dollars" } } },
    output: {
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            return {
                code: typeof code === "string" ? code : "provider_error",
                message: code === "payment_required"
                    ? "This call is paid over x402 v2 or Stripe MPP and no " +
                        "payment was attached. The request itself is valid."
                    : typeof message === "string"
                    ? message
                    : "SBALoanCalculator.org could not answer this call.",
                raw: data.output,
            };
        },
    },
});
