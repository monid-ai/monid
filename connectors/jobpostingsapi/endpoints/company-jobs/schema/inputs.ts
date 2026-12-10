import { z } from "zod";

/** GET /v1/companies/{slug}/jobs — vendor parameter mirror
 *  (https://jobpostingsapi.com/docs/getcompanyjobs). */
export const zCompanyJobsPathParams = z.object({
    slug: z.string().min(1).describe(
        "Company slug or domain (e.g. 'stripe', 'anthropic', 'openai').",
    ),
}).strict();

export const zCompanyJobsQueryParams = z.object({
    q: z.string().min(1).describe(
        "Optional keyword filter within the company's open roles.",
    ).optional(),
    country: z.string().min(2).describe(
        "ISO 3166-1 alpha-2 country code filter (e.g. 'US', 'GB').",
    ).optional(),
    work_arrangement: z.enum(["remote", "hybrid", "onsite"]).describe(
        "Workplace arrangement filter.",
    ).optional(),
    remote: z.boolean().describe(
        "Filter to remote roles (true) or non-remote roles (false).",
    ).optional(),
    include_description: z.boolean().describe(
        "Include full job descriptions in returned items (default true).",
    ).optional(),
    refresh: z.boolean().describe(
        "Trigger a conditional ETag refresh against the employer's live ATS board when supported (default false).",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Maximum job postings returned per page (1-100, default 20).",
    ).optional(),
    page: z.number().int().min(1).describe(
        "1-based page number.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "Opaque pagination cursor from meta.next_cursor.",
    ).optional(),
}).strict();
