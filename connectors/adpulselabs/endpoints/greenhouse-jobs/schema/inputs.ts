import { z } from "zod";

/**
 * `GET /greenhouse/jobs` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zGreenhouseJobsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Greenhouse board slug, domain, or company name (for example " +
            "'stripe' or 'anthropic'). Omit when setting searchAllCompanies " +
            "to true or passing jobIds.",
    ).optional(),
    searchAllCompanies: z.boolean().describe(
        "Search across all 5,640+ indexed Greenhouse boards. Vendor " +
            "default: false.",
    ).optional(),
    jobIds: z.string().min(1).describe(
        "Comma-separated Greenhouse job IDs for direct single-job lookup " +
            "and open/closed verification.",
    ).optional(),
    titleKeywords: z.string().min(1).describe(
        "Filter jobs whose title matches this keyword (for example 'engineer').",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Return remote roles only. Vendor default: false.",
    ).optional(),
    ycOnly: z.boolean().describe(
        "Restrict results to Y Combinator startups. Vendor default: false.",
    ).optional(),
    minSalaryUsd: z.number().int().min(0).describe(
        "Minimum parsed annual salary in USD (for example 150000).",
    ).optional(),
    includeQuestions: z.boolean().describe(
        "Include application form questions for each posting. Vendor " +
            "default: false.",
    ).optional(),
    maxItems: z.number().int().min(1).max(500).describe(
        "Maximum number of jobs to return, 1-500. Vendor default: 100.",
    ).optional(),
}).strict();
