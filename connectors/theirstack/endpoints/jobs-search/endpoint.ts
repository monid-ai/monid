import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobSearchFilters } from "../../schema/job-search.ts";

/**
 * `POST /v1/jobs/search` — find job postings by filters.
 *
 * SYNC and paged by `page` (or `offset`) and `limit`; the page answers
 * `data` (the jobs, each with its company) and `metadata`.
 *
 * BILLED PER JOB RETURNED. TheirStack charges 1 credit per job on the
 * page, so the evidence counts `data`; the estimate is the page size.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Job Postings",
        summary:
            "Search job postings by title, description keywords, technology, location, salary, seniority, company and posting date.",
        description: "Search job postings collected from company career " +
            "sites, ATS platforms and job boards. Filter by job title, " +
            "words or patterns in the description, technologies the job " +
            "mentions (`job_technology_slug_or`), country " +
            "(`job_country_code_or`) or city (`job_location_or`), salary, " +
            "seniority, remote or hybrid, employment type, posting date, " +
            "and the hiring company's name, domain, size, industry, " +
            "funding or tech stack. Each job carries its title, " +
            "description, URL, salary, location, seniority, the " +
            "technologies it mentions and its company (name, domain, " +
            "LinkedIn, size, industry). Every search needs a posting-date " +
            "filter (`posted_at_max_age_days`, `posted_at_gte`, ...) or a " +
            "company filter. 1 credit per job returned, up to 500 a page; " +
            "an empty page costs nothing. Size a search first with " +
            "`theirstack#v1/jobs/search/count`; for companies rather than " +
            "jobs, use `theirstack#v1/companies/search`.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/jobs/search_jobs_v1",
        categories: ["jobs"],
        notes: [
            "Send at least one of `posted_at_max_age_days`, " +
            "`posted_at_min_age_days`, `posted_at_gte`, `posted_at_lte`, " +
            "`job_id_or`, `company_id_or`, `company_domain_or`, " +
            "`company_linkedin_url_or`, `company_name_or`, " +
            "`company_name_case_insensitive_or` or " +
            "`company_name_partial_match_or`; otherwise the call answers " +
            "422 and charges nothing.",
            "Page with `page` (from 0) and the same filters; the last page " +
            "returns fewer than `limit` jobs.",
        ],
    },
    request: { method: "POST", path: "/v1/jobs/search" },
    input: {
        schema: {
            body: zJobSearchFilters.extend({
                limit: zJobSearchFilters.shape.limit.unwrap().default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "job",
            description: "a job returned on the page",
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});
