import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanySearchFilters } from "../../schema/company-search.ts";

/**
 * `POST /v1/companies/search` — find companies by firmographics, the
 * technologies they use and the jobs they post.
 *
 * SYNC and paged by `page` (or `offset`) and `limit`; the page answers
 * `data` (the companies, with the technologies and jobs that matched the
 * filters) and `metadata`.
 *
 * BILLED PER COMPANY RETURNED. TheirStack charges 3 credits per company
 * on the page, so the evidence counts `data`; the estimate is the page
 * size.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Companies by Tech Stack and Hiring",
        summary:
            "Find companies by the technologies they use, the roles they hire for, industry, size, revenue, funding and country.",
        description: "Find companies by the technologies they use " +
            "(`company_technology_slug_or`), the buying-intent topics " +
            "their jobs mention (`company_keyword_slug_or`), the jobs " +
            "they post (`job_filters`: title, country, posting date), " +
            "industry, country, employee count, revenue, funding stage " +
            "and investors. Each company carries its name, domain, " +
            "LinkedIn, industry, size, revenue, funding, headquarters, " +
            "its hiring activity, and the technologies and jobs that " +
            "matched the filters. 3 credits per company returned, up to " +
            "500 a page; an empty page costs nothing. Size a search first " +
            "with `theirstack#v1/companies/search/count`; for one " +
            "company's full tech stack use " +
            "`theirstack#v1/companies/technologies`.",
        docsUrl:
            "https://theirstack.com/en/docs/api-reference/companies/search_companies_v1",
        categories: ["company-enrichment", "jobs"],
        notes: [
            "Technology and buying-intent filters take slugs (`snowflake`, " +
            "`salesforce`), which `theirstack#v0/catalog/keywords` looks " +
            "up for free.",
            "Page with `page` (from 0) and the same filters; the last page " +
            "returns fewer than `limit` companies.",
        ],
    },
    request: { method: "POST", path: "/v1/companies/search" },
    input: {
        schema: {
            body: zCompanySearchFilters.extend({
                limit: zCompanySearchFilters.shape.limit.unwrap().default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company",
            description: "a company returned on the page",
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});
