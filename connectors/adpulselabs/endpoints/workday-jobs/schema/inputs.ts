import { z } from "zod";

/**
 * `GET /workday/jobs` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zWorkdayJobsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Company name, domain, or Workday URL (for example 'NVIDIA'). " +
            "Omit when setting searchAllCompanies to true.",
    ).optional(),
    searchAllCompanies: z.boolean().describe(
        "Search across all 2,680+ indexed Workday portals instead of a " +
            "single employer. Vendor default: false.",
    ).optional(),
    keywords: z.string().min(1).describe(
        "Keyword filter across job metadata (for example 'engineer').",
    ).optional(),
    titleKeywords: z.string().min(1).describe(
        "Filter jobs whose title matches this keyword (for example 'staff').",
    ).optional(),
    locations: z.string().min(1).describe(
        "Location filter (for example 'US' or 'Santa Clara').",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Return remote roles only. Vendor default: false.",
    ).optional(),
    minSalaryUsd: z.number().int().min(0).describe(
        "Minimum parsed annual salary in USD (for example 150000).",
    ).optional(),
    mustMentionTech: z.string().min(1).describe(
        "Require a detected tech stack signal in the job description " +
            "(for example 'go').",
    ).optional(),
    postedWithinDays: z.number().int().min(1).describe(
        "Return jobs posted within the last N days.",
    ).optional(),
    includeDescription: z.boolean().describe(
        "Include full job description text when hydrated in the R2 index. " +
            "Vendor default: false.",
    ).optional(),
    maxItems: z.number().int().min(1).max(500).describe(
        "Maximum number of jobs to return, 1-500. Vendor default: 100.",
    ).optional(),
}).strict();
