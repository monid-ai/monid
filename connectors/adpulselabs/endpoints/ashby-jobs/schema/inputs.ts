import { z } from "zod";

/**
 * `GET /ashby/jobs` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zAshbyJobsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Ashby board slug, domain, or company name (for example 'openai' " +
            "or 'ramp'). Omit when setting searchAllCompanies to true.",
    ).optional(),
    searchAllCompanies: z.boolean().describe(
        "Search across all 3,770+ indexed Ashby startup boards. Vendor " +
            "default: false.",
    ).optional(),
    titleKeywords: z.string().min(1).describe(
        "Filter jobs whose title matches this keyword (for example 'engineer').",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Return strictly remote roles only (excludes hybrid). Vendor " +
            "default: false.",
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
        "Include application form questions for each posting. Vendor " +
            "default: false.",
    ).optional(),
    maxItems: z.number().int().min(1).max(500).describe(
        "Maximum number of jobs to return, 1-500. Vendor default: 100.",
    ).optional(),
}).strict();
