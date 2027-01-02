import { z } from "zod";

/**
 * brandofsacrifice/greenhouse-jobs-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/brandofsacrifice~greenhouse-jobs-scraper/builds/default →
 * actorDefinition.input) on 2026-12-31 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zGreenhouseJobsScraperBody = z.object({
    "boardOrUrl": z.string().describe(
        "Greenhouse or Lever board slug (e.g. cloudflare, stripe) or full careers URL.",
    ),
    "ats": z.enum(["auto", "greenhouse", "lever"]).describe(
        "Auto-detect ATS platform or force greenhouse / lever.",
    ).optional(),
    "maxJobs": z.number().int().min(1).max(250).describe(
        "Maximum number of job postings to return (1-250).",
    ).optional(),
    "departmentKeyword": z.string().describe(
        "Optional filter matching department or team name.",
    ).optional(),
    "locationKeyword": z.string().describe(
        "Optional filter matching job location string (e.g. remote, canada).",
    ).optional(),
});
