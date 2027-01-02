import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchCompaniesBody } from "./schema/inputs.ts";

/** POST /search/companies — structured company search, one record per
 *  result returned. */
export default defineEndpoint({
    meta: {
        displayName: "Search Companies",
        summary: "Find companies by industry, size, headcount growth, " +
            "location, funding and tech stack.",
        description: "Structured search over companies. Combine " +
            "conditions with and/or/not groups over these columns — basic: " +
            "name, tagline, description, domain, universal_name, keyword " +
            "(full-text over name, tagline and description), industry " +
            '(lowercase, e.g. "software development"); size: ' +
            "employee_count (a number, or a range 1-10, 11-50, 51-200, " +
            "201-500, 501-1000, 1001-5000, 5001-10000, 10001+); " +
            "headquarters: country_iso_code (ISO-2, GB not UK), city, " +
            "region; offices: office_country, office_city, office_region; " +
            "growth: employee_growth_1m, employee_growth_6m, " +
            "employee_growth_12m (percent); metadata: founded_year, " +
            "company_type (PRIVATELY_HELD, PUBLIC_COMPANY, NON_PROFIT, ...), " +
            "follower_count, page_verified, category (lowercase); funding: " +
            "total_funding_usd, total_funding_rounds, " +
            "last_funding_amount_usd, last_funding_date, " +
            "funding_stage_normalized (seed_round, series_a, ...), " +
            "has_funding, investor; tools the company uses: technology " +
            "(Salesforce, HubSpot, Snowflake, ...), technology_category " +
            "(lowercase: crm, payroll, ...). Returns up to 1000 companies " +
            "per page with website, headquarters, office locations, " +
            "headcount, growth, funding and technologies, plus `total` for " +
            "the match count; paginate with offset. To find the people who " +
            "work there, pass the result ids to /search/people as a " +
            "current_company_id `in` filter.",
        docsUrl: "https://docs.dataforb2b.ai/api-reference/search-company",
        categories: ["company-enrichment"],
    },
    request: { method: "POST", path: "/search/companies" },
    input: {
        schema: {
            // `count` REQUIRED at the binding (design D25): it is the
            // estimate's whole basis.
            body: zSearchCompaniesBody.required({ count: true }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "records", amount: 1 },
            label: "companies",
        },
        /** Ceiling: the requested count. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.count },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.results") ?? 0,
            },
        }),
    },
});
