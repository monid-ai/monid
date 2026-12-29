import { z } from "zod";
import {
    zCountryCode,
    zDate,
    zDomain,
    zEmployeeSizeRange,
} from "../../../schema/common.ts";

/** Bloomberry GET /signals/jobs.json query params — the faithful vendor
 *  mirror (docs.bloomberry.com/reference/get_signals-jobs-json). At least
 *  one of `keyword`, `normalized_job_titles` or `domain` is required. */
export const zJobPostingsQueryParams = z.object({
    keyword: z.string().min(1).optional().describe(
        "Full-text search over job titles and descriptions, e.g. 'Snowflake' " +
            "or 'machine learning OR LLMs' (separate alternatives with OR; no " +
            "quotes).",
    ),
    normalized_job_titles: z.array(z.string().min(1)).optional().describe(
        "Normalized job titles, e.g. ['backend engineer', 'frontend " +
            "engineer']. Valid values: the 2nd column of " +
            "https://api.revealera.com/normalized_job_titles.txt. " +
            "Semicolon-separated on the wire.",
    ),
    domain: zDomain.optional().describe(
        "Only this company's job postings.",
    ),
    search_job_title_only: z.boolean().optional().describe(
        "With `keyword`: true searches job titles only, not descriptions. " +
            "Default false.",
    ),
    exact_match: z.boolean().optional().describe(
        "With `keyword`: true requires the exact phrase in order. Default " +
            "true.",
    ),
    begin_date: zDate.optional().describe(
        "Earliest posting date. Default 2020-01-01.",
    ),
    end_date: zDate.optional().describe("Latest posting date. Default today."),
    search_companies_added_before_date: zDate.optional().describe(
        "Only companies added to Bloomberry on or before this date — use it " +
            "for trend counts so newly added companies don't inflate recent " +
            "months.",
    ),
    active_only: z.boolean().optional().describe(
        "true returns only postings that are still live. Default false.",
    ),
    remote_only: z.boolean().optional().describe(
        "true returns only remote postings. Default false.",
    ),
    countries: z.array(zCountryCode).optional().describe(
        "Company HEADQUARTERS country, ISO 3166-1 alpha-2 (e.g. ['US', " +
            "'GB']). Semicolon-separated on the wire.",
    ),
    region_countries: z.array(zCountryCode).optional().describe(
        "Country where the JOB is located, ISO 3166-1 alpha-2. Postings " +
            "whose location could not be parsed are left out. " +
            "Semicolon-separated on the wire.",
    ),
    company_size_range: z.array(zEmployeeSizeRange).optional().describe(
        "Company headcount band(s). Semicolon-separated on the wire.",
    ),
    company_industry: z.array(z.string().min(1)).optional().describe(
        "LinkedIn industry name(s), e.g. 'Software Development'. Valid " +
            "values: https://api.revealera.com/linkedin_industries.txt. " +
            "Semicolon-separated on the wire.",
    ),
    show_facets: z.boolean().optional().describe(
        "true adds monthly counts of matching postings (or companies, see " +
            "`facet_on`). Combine with limit 0 for a free count/trend.",
    ),
    facet_on: z.enum(["jobs", "company_domain"]).optional().describe(
        "What the facets count: 'jobs' (default) or 'company_domain' " +
            "(unique companies per month). Ignored unless show_facets.",
    ),
    limit: z.number().int().min(0).max(20).optional().describe(
        "Postings per page, 0-20. Default 20. 0 returns only the total " +
            "count (and facets) and costs nothing.",
    ),
    next_token: z.string().min(1).optional().describe(
        "Cursor from `pagination.next_token` in the previous response. " +
            "Omit for the first page.",
    ),
});
