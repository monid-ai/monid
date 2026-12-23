import { z } from "zod";

export const zBody = z.strictObject({
    "brand_domain": z.string().min(3).max(120).describe(
        'Target brand root domain to measure in Google organic, Google AI Overview, and ChatGPT Search (e.g. "linear.app").',
    ),
    "queries": z.array(z.string().min(2).max(160)).min(1).max(3).describe(
        "1 to 3 high-intent buyer search queries to probe live across Google SERP, AI Overview, and ChatGPT.",
    ),
    "brand_aliases": z.array(z.string().min(2).max(60)).max(5).describe(
        'Optional brand name aliases or product names (e.g. ["Linear", "Linear App"]) used for text mention matching.',
    ).optional(),
    "country": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).optional()
        .describe(
            "Two-letter ISO country code for Google and ChatGPT localization (default: US).",
        ),
    "check_site_crawler_access": z.boolean().optional().describe(
        "Set true to fetch live https://<brand_domain>/robots.txt and /llms.txt and flag blocked AI crawlers.",
    ),
}).describe(
    "Measure live brand visibility across Google organic SERP, Google AI Overview, ChatGPT citations, and site AI crawler readiness.",
);
