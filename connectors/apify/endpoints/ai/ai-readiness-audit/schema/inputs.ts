import { z } from "zod";

/**
 * AdmiralCapy/ai-readiness-audit — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~ai-readiness-audit/builds/default →
 * actorDefinition.input) on 2026-12-02 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAiReadinessAuditBody = z.object({
    "startUrls": z.array(z.string()).describe(
        "Home pages or any page on a site. Each distinct site becomes one row, whatever page of it you paste.",
    ),
    "maxSites": z.number().int().min(1).max(500).describe(
        "The hard cap on sites audited, applied in list order. You pay per site, so this caps the cost of a run.",
    ).optional(),
    "maxPagesPerSite": z.number().int().min(1).max(20).describe(
        "Pages measured for one site, the home page included. More pages give a better content score and cost no more per site.",
    ).optional(),
    "maxConcurrency": z.number().int().min(1).max(20).describe(
        "How many sites are read at once. The Actor sends at most 5 requests at once and 10 a second to one host.",
    ).optional(),
    "respectRobotsTxt": z.boolean().describe(
        "Read robots.txt for every path, skip what it disallows and honour its Crawl-delay. Turn it off only for a site you own.",
    ).optional(),
    "sampleFromSitemap": z.boolean().describe(
        "Take the measured pages from the sitemap, spread across its first path sections. Off, the Actor follows links from the home page instead.",
    ).optional(),
    "includePageDetails": z.boolean().describe(
        "Keep the measurement of every page in the row. Off, the row holds only the site summary, for smaller exports.",
    ).optional(),
    "requestTimeoutSecs": z.number().int().min(5).max(60).describe(
        "Time limit for one request. A slow site needs a larger value.",
    ).optional(),
    "trackChanges": z.boolean().describe(
        "Compare each site with the saved state of the previous run of the same state name. Each row then reports what changed.",
    ).optional(),
    "stateName": z.string().describe(
        "Which saved state to read and write when Track changes is on. Use one name per watched list.",
    ).optional(),
});
