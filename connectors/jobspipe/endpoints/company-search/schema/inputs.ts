import { z } from "zod";
import { zPageLimit, zSearchCursor } from "../../../schema/common.ts";

const zTechSlugs = (text: string) =>
    z.array(z.string()).max(10).optional().describe(text);

/** JobsPipe `POST /v1/companies/search` request body (the vendor's OpenAPI
 *  of 2026-12-20). */
export const zJobsPipeCompanySearchBody = z.strictObject({
    company_technology_slug_or: zTechSlugs(
        "Companies using ANY of these technologies (slugs from " +
            "/technologies/resolve). At most 10.",
    ),
    company_technology_slug_and: zTechSlugs(
        "Companies using ALL of these technologies. At most 10.",
    ),
    company_technology_slug_not: zTechSlugs(
        "Leave out companies with any evidence, at any tier, for these " +
            "technologies. At most 10.",
    ),
    expand_technology_slugs: zTechSlugs(
        "Technologies to report in technologies_found beside the ones you " +
            "filtered on. On its own, returns companies using any of them.",
    ),
    min_num_jobs_found: z.number().int().min(1).optional().describe(
        "Only companies with at least this many postings matching the " +
            "technology filters.",
    ),
    company_country_code_or: z.array(z.string()).optional().describe(
        "ISO 3166-1 alpha-2 codes. Matches the country of the postings " +
            "that name the technology, not the headquarters country.",
    ),
    company_domain_or: z.array(z.string()).optional().describe(
        "Only these companies, by domain.",
    ),
    company_name_or: z.array(z.string()).optional().describe(
        "Only these companies, by name (case, punctuation and a trailing " +
            "legal suffix are ignored).",
    ),
    min_employee_count: z.number().int().min(0).optional().describe(
        "Only companies with at least this many employees.",
    ),
    max_employee_count: z.number().int().min(0).optional().describe(
        "Only companies with at most this many employees.",
    ),
    employer_type_or: z.array(z.enum(["employer", "agency", "broker"])).min(1)
        .max(3).optional().describe(
            'Which kinds of company to return. "employer" (the default) ' +
                "hires for itself and also covers companies not classified " +
                'yet. "agency" is a staffing or recruitment firm, whose ' +
                'postings name its clients\' technologies. "broker" is a ' +
                "job board, relister or aggregator republishing other " +
                'companies\' postings. Default ["employer"].',
        ),
    include_total_results: z.boolean().optional().describe(
        "Also count every matching company in metadata.total_results " +
            "(slower).",
    ),
    order_by: z.array(z.strictObject({
        field: z.enum([
            "num_jobs",
            "num_jobs_found",
            "num_jobs_last_30_days",
            "employee_count",
        ]),
        desc: z.boolean().optional(),
    })).max(3).optional().describe(
        "Sort order, num_jobs_found descending by default. num_jobs_found " +
            "counts the postings that name the technologies asked for. " +
            "num_jobs and num_jobs_last_30_days are company-wide totals.",
    ),
    limit: zPageLimit("companies", 25),
    page: z.number().int().min(0).optional().describe(
        "Zero-based page. Paging stops at 10,000 companies deep.",
    ),
    offset: z.number().int().min(0).optional().describe(
        "Companies to skip. Paging stops at 10,000 companies deep.",
    ),
    cursor: zSearchCursor,
    tier_min: z.enum(["confirmed", "likely", "mentioned"]).optional()
        .describe(
            "Weakest evidence that counts: confirmed (two independent " +
                "checks agree), likely (a stated requirement or two " +
                "postings; the default) or mentioned (a single mention).",
        ),
    detail: z.enum(["compact", "full"]).optional().describe(
        "full (the default) is the whole stack. compact answers each " +
            "company without technology_slugs, technology_names and " +
            "num_technologies and trims each technologies_found entry: " +
            "about 500 bytes per company.",
    ),
    include_sample_jobs: z.boolean().optional().describe(
        "Add sample_jobs to each technologies_found entry: up to 3 of the " +
            "newest postings from the last 180 days that named the " +
            "technology, with id, title, url and posted_at. Free. Default " +
            "false.",
    ),
    job_filters: z.object({
        job_country_code_or: z.array(z.string()).optional(),
        posted_at_max_age_days: z.number().int().min(1).optional(),
    }).optional().describe(
        "Scopes the evidence to postings. Only job_country_code_or and " +
            "posted_at_max_age_days are applied; other keys are ignored.",
    ),
});
