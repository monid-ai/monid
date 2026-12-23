import { defineProvider } from "@shared/core";
import { z } from "zod";

/**
 * TrencherAI (aitrencher.xyz): deterministic token safety and on-chain
 * data for trading agents, plus small web and EVM utilities, over
 * `https://api.aitrencher.xyz`. Every answer is computed from on-chain
 * and market data by fixed rules; no model generates the output.
 *
 * THERE IS NO API KEY. The seller is x402-native (x402 v2): a paid call
 * answers HTTP 402 with a base64-JSON `PAYMENT-REQUIRED` header (scheme
 * `exact`, network `eip155:8453` = Base, asset USDC
 * 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913, payTo
 * 0xd3c3b0b35a9252f438ac3c86ca0ce18caa02ccab), and the payer retries the
 * same request with a `PAYMENT-SIGNATURE` header. So this provider declares
 * an EMPTY credential shape and an identity `auth.inject` that adds
 * nothing, the alienprobe posture: the compiler requires an inject fn to
 * resolve, and an empty shape states that no secret exists. Paying the 402
 * is a TRANSPORT concern this format does not model: through
 * `directTransport` a paid door returns its 402 as data, zero-billed.
 *
 * Prices are fixed per successful call, in US dollars settled 1:1 as USDC,
 * from $0.001 to $0.03 (read live 2026-12-23 from openapi.json
 * `x-payment-info` and the 402 `accepts[0].amount`). The 402 challenge is
 * issued before input validation, so an invalid input also answers 402;
 * the endpoint schemas gate inputs before the wire. No response carries a
 * meter, so there is no `consolidate`: the derived flat fold is the bill.
 */
export default defineProvider({
    name: "trencherai",
    meta: {
        displayName: "TrencherAI",
        summary: "Pre-buy token safety checks, bundler detection, token " +
            "scores, and smart money activity on Base, paid per call " +
            "over x402.",
        description: "TrencherAI gives trading agents deterministic data " +
            "before and around a token buy: an all-in-one pre-buy check " +
            "with a PASS, WARN, or FAIL verdict, anti-bundler and dev " +
            "holdings analysis, token scores from 0 to 100, token theses " +
            "with breaking news matches, top scoring Base tokens, and " +
            "smart money activity. Token checks cover Base, BSC, and " +
            "Solana where stated. It also offers small utilities: an EVM " +
            "wallet profile, a multichain gas tracker, URL to Markdown, " +
            "and domain DNS, TLS, and HTTP inspection, plus a $0.001 ping " +
            "to test an x402 payment flow. Paid per call in USDC on Base " +
            "over x402, from $0.001 to $0.03, with no account and no API " +
            "key. The same tools are available over remote MCP at " +
            "https://api.aitrencher.xyz/mcp.",
        homepageUrl: "https://aitrencher.xyz",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["crypto-signals", "onchain-data", "web-extraction"],
        notes: [
            "Payment is x402 v2, not an API key: every paid endpoint first " +
            "answers 402 with a base64-JSON PAYMENT-REQUIRED header " +
            "(exact scheme, USDC on Base eip155:8453, payTo " +
            "0xd3c3b0b35a9252f438ac3c86ca0ce18caa02ccab); the payer " +
            "retries with PAYMENT-SIGNATURE. A transport that cannot pay " +
            "sees the 402 as the result, zero-billed.",
            "The 402 challenge is issued before input validation, so a " +
            "missing or malformed parameter also answers 402. Validate " +
            "inputs before paying.",
            "Scores, verdicts, and signals are data, not financial " +
            "advice.",
        ],
    },
    auth: {
        /** No secret exists: payment is per-request x402, not a key. An
         *  EMPTY shape (not the `{apiKey}` default) so no variable is ever
         *  required and no key is ever invented. */
        credentials: z.object({}),
        /** Identity inject: the compiler requires one to resolve; it adds
         *  nothing to the outgoing request. */
        inject: ({ data }) => data.request,
    },
    request: { baseUrl: "https://api.aitrencher.xyz" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        /** THE credit system (design D26): TrencherAI prices in US dollars
         *  (x-payment-info `price.mode: fixed`, currency USD), settled 1:1
         *  as USDC, so the pool IS dollars. */
        credits: { default: { label: "US dollars (USDC on Base)" } },
    },
    output: {
        /** The 402 body is the x402 v2 challenge itself
         *  (`{x402Version: 2, error: "Payment Required", resource,
         *  accepts, extensions}`), so a 402 is named for what it is. Other
         *  errors read `error`, then `message`. The raw body rides along
         *  untouched. */
        fromError: ({ data, utils }) => {
            const body = data.output;
            if (body === null || typeof body !== "object") {
                return {
                    message: typeof body === "string" && body !== ""
                        ? body
                        : "TrencherAI error",
                    raw: body,
                };
            }
            const version = utils.json.optionalGet(body, "$.x402Version");
            const error = utils.json.optionalGet(body, "$.error");
            if (version === 2 && error === "Payment Required") {
                return {
                    message: "payment_required: this call is paid per " +
                        "request over x402 (USDC on Base); the transport " +
                        "must pay the PAYMENT-REQUIRED challenge and " +
                        "retry with PAYMENT-SIGNATURE",
                    raw: body,
                };
            }
            const message = utils.json.optionalGet(body, "$.message");
            const text = [error, message].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "TrencherAI error",
                raw: body,
            };
        },
    },
});
