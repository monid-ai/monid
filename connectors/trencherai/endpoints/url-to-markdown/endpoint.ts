import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTrencheraiUrlToMarkdownQueryParams } from "./schema/inputs.ts";

/** GET /api/url-to-markdown: $0.002 USDC per call over x402 v2 on Base. */
export default defineEndpoint({
    meta: {
        displayName: "TrencherAI URL to Markdown",
        summary: "Convert a public web page into clean Markdown.",
        description:
            "Fetches a public HTTP or HTTPS page and converts it into clean, structured Markdown, with optional title, description, and canonical metadata and optional link preservation. Rule based and protected against requests to private networks.",
        docsUrl: "https://api.aitrencher.xyz/openapi.json",
        categories: ["web-extraction"],
        notes: [
            "$0.002 USDC per successful call, paid over x402 v2 on Base.",
            "Invalid inputs are answered with the 402 payment challenge before they are validated, so validate the input before paying.",
        ],
    },
    request: { method: "GET", path: "/api/url-to-markdown" },
    input: {
        schema: {
            // vendor defaults at the binding (D25); the mirror stays optional-only
            queryParams: zTrencheraiUrlToMarkdownQueryParams.extend({
                maxChars: zTrencheraiUrlToMarkdownQueryParams.shape.maxChars
                    .unwrap().default(12000),
                includeLinks: zTrencheraiUrlToMarkdownQueryParams.shape
                    .includeLinks.unwrap().default(true),
                includeMeta: zTrencheraiUrlToMarkdownQueryParams.shape
                    .includeMeta.unwrap().default(true),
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
