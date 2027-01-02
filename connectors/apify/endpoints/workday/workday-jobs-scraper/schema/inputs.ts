import { z } from "zod";

/**
 * brandofsacrifice/workday-jobs-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/brandofsacrifice~workday-jobs-scraper/builds/default →
 * actorDefinition.input) on 2026-12-31 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zWorkdayJobsScraperBody = z.object({
    "orgOrUrl": z.string().describe(
        "Organization slug (e.g. 'linear', 'Visa', 'nvidia'), Workday spec ('tenant:wd5:SiteName'), or full career board URL.",
    ),
    "provider": z.enum(["auto", "ashby", "smartrecruiters", "workday"])
        .describe("Select provider explicitly or auto-detect from slug/URL.")
        .optional(),
    "maxJobs": z.number().int().min(1).max(200).describe(
        "Maximum number of job postings to return (1-200).",
    ).optional(),
    "keyword": z.string().describe(
        "Optional case-insensitive filter for job title or search text.",
    ).optional(),
    "locationKeyword": z.string().describe(
        "Optional case-insensitive filter for job location (e.g. 'remote', 'new york').",
    ).optional(),
});
