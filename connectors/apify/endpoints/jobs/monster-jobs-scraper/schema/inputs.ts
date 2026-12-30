import { z } from "zod";

/**
 * khadinakbar/monster-jobs-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~monster-jobs-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zMonsterJobsScraperBody = z.object({
    searchQuery: z.string().describe(
        "Use this when you want Monster.com jobs for a role or keyword. Enter plain text such as 'software engineer' or 'registered nurse'. Defaults to 'software engineer'. This is not a Monster URL; paste URLs into Start URLs instead.",
    ).optional(),
    location: z.string().describe(
        "Use this to limit jobs to a city, state, or area. Enter text such as 'New York, NY', 'Texas', or 'Remote'. Defaults to blank, which returns jobs across the United States. This is not a country code.",
    ).optional(),
    maxResults: z.number().int().min(1).max(1000).describe(
        "Use this to cap the number of Monster jobs returned and billed in one run. Accepts 1 to 1000; the default is 50. The actor stops before charging past this limit. This is not a page count. Free Apify plan runs return up to 10 results per run.",
    ).optional(),
    remote: z.enum(["any", "only", "exclude"]).describe(
        "Use this to keep only remote jobs, drop them, or keep everything. 'only' returns remote jobs, 'exclude' returns on-site jobs, 'any' returns all.",
    ).optional(),
    jobAgeDays: z.number().int().min(0).max(365).describe(
        "Use this to keep only jobs posted within the last N days. Accepts 0 to 365 days; 0 or empty means no age limit.",
    ).optional(),
    newSince: z.string().describe(
        "Use this for monitoring runs: keep only jobs posted on or after this date. Format YYYY-MM-DD or full ISO date. Leave empty for no date limit.",
    ).optional(),
    enrichDetails: z.boolean().describe(
        "Search results already include the full job description, so this is off by default and not charged on search rows. Leave off unless you have a reason to re-fetch detail pages.",
    ).optional(),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "Use this when you already have Monster search or job-detail URLs. Accepts URLs like https://www.monster.com/jobs/search?q=nurse&where=Texas or https://www.monster.com/job-openings/... . When set, Search query and Location are ignored. This is not for LinkedIn, Indeed, or Glassdoor URLs.",
    ).optional(),
    maxConcurrency: z.number().int().min(1).max(20).describe(
        "Use this to tune how many requests run in parallel. Accepts 1 to 20; the default is 8. Lower it if you see blocks; raise it for faster large runs. This does not change how many jobs are returned.",
    ).optional(),
    debugDumpHtml: z.boolean().describe(
        "Use this only when troubleshooting empty results. When true, raw HTML of blocked or empty pages is saved to the key-value store under DEBUG- keys. Defaults to false. This adds storage but no extra billing events.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Use this to choose proxies. Monster.com is protected by DataDome, so Apify residential proxies are strongly recommended and enabled by default. Datacenter proxies will usually be blocked. This is required for reliable results.",
    ).optional(),
});
