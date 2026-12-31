import { defineProvider } from "@shared/core";
import { z } from "zod";

/**
 * Ollie Reads Labels (olliereadslabels.com): independent INCI, food,
 * supplement, household, and pet ingredient label intelligence backed by
 * Ollie's 332-concept ontology (203 CAS numbers, 53 E-numbers, 91 EU Annex III
 * fragrance allergen rules).
 *
 * PAYMENT: `POST /api/v1/decode-batch` is paid per call ($0.002 USD for up to
 * 25 labels) over x402 v2 (scheme `exact`, USDC on Base `eip155:8453`,
 * `PAYMENT-REQUIRED` / `PAYMENT-SIGNATURE` / `PAYMENT-RESPONSE`) or Stripe MPP
 * (`WWW-Authenticate: Payment` / `Authorization: Payment` / `Payment-Receipt`).
 * There is no API key and no account: the credential shape is empty and
 * `auth.inject` adds nothing. `GET /api/agent-search` is free.
 *
 * BILLING: pool is US dollars (`default`). Invalid payloads return HTTP 400
 * BEFORE any payment challenge; unpaid requests return HTTP 402 at zero usage.
 * Discovery: https://olliereadslabels.com/.well-known/x402.json
 */
export default defineProvider({
    name: "olliereadslabels",
    meta: {
        displayName: "Ollie Reads Labels",
        summary:
            "Batch INCI, food, supplement, household, and pet ingredient label decoder ($0.002/call) plus free guide search.",
        description: "Independent ingredient label intelligence backed by " +
            "Ollie's 332-concept ontology (203 CAS numbers, 53 E-numbers, " +
            "and 91 EU Annex III fragrance allergen rules). Decode 1 to 25 " +
            "cosmetic, food, supplement, cleaning, laundry, or pet " +
            "ingredient lists in one batch call for $0.002 USD over x402 " +
            "v2 (Base USDC) or Stripe MPP, or search calculators and pet " +
            "emergency references for free.",
        homepageUrl: "https://olliereadslabels.com",
        docsUrl: "https://olliereadslabels.com/llms.txt",
        categories: ["ingredient-safety", "web-search"],
        notes: [
            "No API key required: paid batch calls use x402 v2 (USDC on " +
            "Base, eip155:8453) or Stripe MPP; discovery search is free.",
            "Payload validation runs before charging: HTTP 400 and unpaid " +
            "HTTP 402 responses settle at zero usage.",
            "For free single-label decoding, see the Streamable HTTP MCP " +
            "server at https://olliereadslabels.com/mcp.",
        ],
    },
    auth: {
        credentials: z.object({}),
        inject: ({ data }) => data.request,
    },
    request: {
        baseUrl: "https://olliereadslabels.com",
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
                    : "Ollie Reads Labels could not answer this call.",
                raw: data.output,
            };
        },
    },
});
