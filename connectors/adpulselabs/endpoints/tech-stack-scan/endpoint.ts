import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTechStackScanQueryParams } from "./schema/inputs.ts";

/**
 * `GET /stackscope/scan` — browserless detection of 220+ web technologies,
 * static GTM ad pixel unpacking, and 70+ DNS-verified enterprise SaaS tools.
 * Flat PER_CALL: $0.0005 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Tech Stack & Ad Pixel Scan",
        summary: "Detect 220+ web technologies, unpack static GTM ad " +
            "pixels, and verify 70+ SaaS tools via DNS ($0.0005/call).",
        description: "Browserless website technology, ad-pixel, and DNS " +
            "SaaS detector. Inspects HTTP headers, HTML, static Google Tag " +
            "Manager containers (surfacing consent-gated Google Ads AW-, " +
            "Meta, LinkedIn, TikTok, Bing, and GA4 pixel IDs), and DNS " +
            "MX/SPF/TXT/DMARC records (verifying 70+ enterprise SaaS tools " +
            "even when the homepage returns WAF 403). Optionally runs in " +
            "DNS-only mode (`skipHttp=true`) or fetches `/ads.txt` " +
            "(`checkAdsTxt=true`).",
        categories: ["company-enrichment", "seo"],
        notes: [
            "Flat $0.0005 per successful call.",
            "Set `skipHttp=true` for ultra-fast DNS-only SaaS checks on " +
            "WAF-protected domains.",
        ],
    },
    request: { method: "GET", path: "/stackscope/scan" },
    input: { schema: { queryParams: zTechStackScanQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0005 },
            label: "tech stack scan",
            description: "one domain tech-stack, pixel, and DNS SaaS scan",
        },
    },
});
