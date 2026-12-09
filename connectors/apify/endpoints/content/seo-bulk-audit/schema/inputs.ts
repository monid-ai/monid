import { z } from "zod";

/**
 * AdmiralCapy/seo-bulk-audit — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~seo-bulk-audit/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zSeoBulkAuditBody = z.object({
    "startUrls": z.array(z.string()).describe(
        "Home pages, section pages or sitemap addresses. The crawl follows internal links from every page it audits.",
    ),
    "maxUrls": z.number().int().min(1).max(20000).describe(
        "The hard cap on pages fetched and audited. You pay for audited pages only, so this caps the cost of a run.",
    ).optional(),
    "maxConcurrency": z.number().int().min(1).max(20).describe(
        "How many requests run at once. The Actor never sends more than 5 at once or 10 a second to one host.",
    ).optional(),
    "respectRobotsTxt": z.boolean().describe(
        "Read robots.txt for every host and skip a disallowed page without fetching it. Its Crawl-delay is honoured.",
    ).optional(),
    "followSitemaps": z.boolean().describe(
        "Read the sitemaps listed in robots.txt and /sitemap.xml, and audit their URLs before following links.",
    ).optional(),
    "includeUrlPatterns": z.array(z.string()).describe(
        "Regular expressions. When set, only matching URLs are audited, such as `/blog/`. Start URLs are always audited.",
    ).optional(),
    "excludeUrlPatterns": z.array(z.string()).describe(
        "Regular expressions. A matching URL is skipped, such as `/tag/` or `\\?page=`.",
    ).optional(),
    "checkExternalLinks": z.boolean().describe(
        "Send a HEAD request to external links and report the ones that answer with an error. Capped at 200 links per run.",
    ).optional(),
});
