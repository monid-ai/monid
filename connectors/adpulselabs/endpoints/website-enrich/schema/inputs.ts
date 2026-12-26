import { z } from "zod";

/**
 * `GET /sitebrief/enrich` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zWebsiteEnrichQueryParams = z.object({
    domain: z.string().min(1).describe(
        "Company domain, URL, or work email (for example 'linear.app').",
    ),
    includePricing: z.boolean().describe(
        "Extract live /pricing tier details when available. Vendor " +
            "default: true.",
    ).optional(),
    includeLlmsTxt: z.boolean().describe(
        "Fetch and return /llms.txt summary when available. Vendor " +
            "default: true.",
    ).optional(),
    includeMarkdown: z.boolean().describe(
        "Include a clean Markdown company brief. Vendor default: true.",
    ).optional(),
    includeDns: z.boolean().describe(
        "Inspect DNS MX and SPF records for email provider detection. " +
            "Vendor default: true.",
    ).optional(),
    includePeople: z.boolean().describe(
        "Extract leadership and team names from public pages such as " +
            "/about and /impressum. Vendor default: true.",
    ).optional(),
    maxPagesPerDomain: z.number().int().min(1).max(6).describe(
        "Maximum public pages to crawl per domain, 1-6. Vendor default: 4.",
    ).optional(),
}).strict();
