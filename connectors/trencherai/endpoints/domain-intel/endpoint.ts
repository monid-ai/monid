import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiDomainIntelQueryParams } from "./schema/inputs.ts";

/** GET /api/domain-intel: $0.002 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI Domain Intel",
        summary:
            "DNS records, TLS certificate, and HTTPS status for a public domain.",
        description:
            "Inspects one public domain in a single call: DNS records (A, AAAA, MX, TXT, NS), TLS certificate validity, issuer, and days remaining, and HTTPS status, redirects, and response headers. Choose which checks run with checks.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "$0.002 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/domain-intel" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiDomainIntelQueryParams.extend({
                checks: zTrencheraiDomainIntelQueryParams.shape.checks.unwrap()
                    .default("dns,ssl,http"),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            // x-payment-info price.amount "0.002" USD; 402 accepts[0].amount
            // "2000" (USDC, 6 decimals), read live 2026-12-23
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});
