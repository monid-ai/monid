import { z } from "zod";

/**
 * `GET /stackscope/scan` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zTechStackScanQueryParams = z.object({
    domain: z.string().min(1).describe(
        "Company domain, URL, or work email (for example 'linear.app' or " +
            "'klaviyo.com').",
    ),
    unpackGtm: z.boolean().describe(
        "Unpack static Google Tag Manager containers for consent-gated ad " +
            "pixel IDs (Google Ads AW-, Meta, LinkedIn, TikTok, Bing, GA4). " +
            "Vendor default: true.",
    ).optional(),
    checkDns: z.boolean().describe(
        "Verify 70+ enterprise SaaS tools via DNS MX, SPF, TXT, and DMARC " +
            "records even behind WAF 403 homepages. Vendor default: true.",
    ).optional(),
    skipHttp: z.boolean().describe(
        "Skip HTTP homepage fetch and run DNS-only SaaS verification. " +
            "Vendor default: false.",
    ).optional(),
    checkAdsTxt: z.boolean().describe(
        "Also fetch and summarize the domain's /ads.txt file. Vendor " +
            "default: false.",
    ).optional(),
}).strict();
