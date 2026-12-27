import { z } from "zod";

/**
 * `GET /lever/jobs` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zLeverJobsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Lever board slug, `eu:<slug>`, domain, or company name (for " +
            "example 'palantir'). Omit when setting searchAllCompanies to " +
            "true or passing jobIds.",
    ).optional(),
    searchAllCompanies: z.boolean().describe(
        "Search across all 1,663 indexed US and EU Lever boards. Vendor " +
            "default: false.",
    ).optional(),
    boardRegion: z.enum(["all", "us", "eu"]).describe(
        "Restrict to US (`api.lever.co`), EU (`api.eu.lever.co`), or all " +
            "Lever boards. Vendor default: 'all'.",
    ).optional(),
    jobIds: z.string().min(1).describe(
        "Comma-separated Lever job IDs (`<slug>:<uuid>` or " +
            "`eu:<slug>:<uuid>`) for direct single-job lookup.",
    ).optional(),
    titleKeywords: z.string().min(1).describe(
        "Filter jobs whose title matches this keyword (for example 'engineer').",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Return remote roles only. Vendor default: false.",
    ).optional(),
    hasEquity: z.boolean().describe(
        "Return only roles mentioning equity compensation. Vendor " +
            "default: false.",
    ).optional(),
    ycOnly: z.boolean().describe(
        "Restrict results to Y Combinator startups. Vendor default: false.",
    ).optional(),
    minSalaryUsd: z.number().int().min(0).describe(
        "Minimum parsed annual salary in USD (for example 150000).",
    ).optional(),
    includeQuestions: z.boolean().describe(
        "Include `/apply` application form questions for each posting. " +
            "Vendor default: false.",
    ).optional(),
    maxItems: z.number().int().min(1).max(500).describe(
        "Maximum number of jobs to return, 1-500. Vendor default: 100.",
    ).optional(),
}).strict();
