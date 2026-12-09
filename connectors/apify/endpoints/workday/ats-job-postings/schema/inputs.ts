import { z } from "zod";

/**
 * AdmiralCapy/ats-job-postings — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~ats-job-postings/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAtsJobPostingsBody = z.object({
    "companies": z.array(z.any()).describe(
        "Company names, websites or job board links, one per line. Examples: `GitLab`, `gitlab.com`, `https://jobs.lever.co/spotify`, `ashby:openai`.",
    ),
    "titleKeywords": z.array(z.any()).describe(
        "Keep only jobs whose title contains any of these words. Not case sensitive. Leave empty for all jobs.",
    ).optional(),
    "excludeTitleKeywords": z.array(z.any()).describe(
        "Drop jobs whose title contains any of these words, such as `intern` or `manager`. Not case sensitive. Applied after Job title keywords.",
    ).optional(),
    "departments": z.array(z.any()).describe(
        "Keep only jobs whose department contains any of these words, such as `Engineering` or `Sales`. Not case sensitive. Leave empty for all departments.",
    ).optional(),
    "locationKeywords": z.array(z.any()).describe(
        "Keep only jobs whose location contains any of these words, such as `London` or `Germany`. Not case sensitive.",
    ).optional(),
    "remoteOnly": z.boolean().describe(
        "Keep only jobs marked remote by the job board, or with Remote in their location.",
    ).optional(),
    "hasSalary": z.boolean().describe(
        "Keep only jobs whose board publishes a salary range.",
    ).optional(),
    "minSalary": z.number().int().min(0).max(10000000).describe(
        "Keep only jobs whose published yearly salary starts at or above this number, in the currency the board states. Jobs paid hourly, monthly or without a salary are left out. Leave empty for all.",
    ).optional(),
    "postedWithinDays": z.number().int().min(1).max(365).describe(
        "Keep only jobs posted in the last N days. Leave empty for all.",
    ).optional(),
    "maxJobsPerCompany": z.number().int().min(1).max(10000).describe(
        "Stop after this many matching jobs from one company. Leave empty for all. The form starts at 10 for a quick first run: clear it to get every job.",
    ).optional(),
    "maxItems": z.number().int().min(1).max(1000000).describe(
        "Stop the run after this many jobs.",
    ).optional(),
    "trackChanges": z.boolean().describe(
        "Remember the jobs returned, mark each job as new or not, and list in the Company report the jobs closed since the last run. Run it on a schedule to watch your companies.",
    ).optional(),
    "onlyNewJobs": z.boolean().describe(
        "Return only jobs not returned by an earlier run with the same state key. You pay only for new jobs. Turns on Track changes.",
    ).optional(),
    "stateKey": z.string().describe(
        "Name for the memory of jobs already returned, used by Track changes and Only new jobs. Use a different key for each list you watch.",
    ).optional(),
});
