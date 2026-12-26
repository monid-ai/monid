import { z } from "zod";

/**
 * `GET /rolesignal/jobs` query params — faithful vendor mirror, optionality
 * only (D25).
 */
export const zRolesignalJobsQueryParams = z.object({
    company: z.string().min(1).describe(
        "Company domain, work email, career URL, or ATS slug (for example " +
            "'ramp.com' or 'stripe.com').",
    ),
    keywords: z.string().min(1).describe(
        "Keyword filter across normalized job fields (for example 'engineer').",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Return remote roles only. Vendor default: false.",
    ).optional(),
    minSalaryUsd: z.number().int().min(0).describe(
        "Minimum parsed annual salary in USD (for example 150000).",
    ).optional(),
    postedWithinDays: z.number().int().min(1).describe(
        "Return jobs posted within the last N days.",
    ).optional(),
    maxItems: z.number().int().min(1).max(500).describe(
        "Maximum number of jobs to return, 1-500. Vendor default: 100.",
    ).optional(),
}).strict();
