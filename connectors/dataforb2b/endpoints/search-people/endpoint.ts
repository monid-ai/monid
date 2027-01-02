import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchPeopleBody } from "./schema/inputs.ts";

/** POST /search/people — structured search over professional profiles, one
 *  record per result returned. */
export default defineEndpoint({
    meta: {
        displayName: "Search People",
        summary: "Find professional profiles by employer, title, skills, " +
            "education, location, and their employer's funding, open jobs " +
            "and tech stack.",
        description: "Structured search over professional profiles. " +
            "Combine conditions with and/or/not groups over these columns — " +
            "profile: first_name, last_name, profile_location, " +
            "profile_location_radius (`=`, city in value, km in value2), " +
            "profile_country (ISO-2 uppercase, GB not UK), " +
            "profile_industry, follower_count, keyword (headline), summary " +
            "(About section); current job: current_company, " +
            "current_company_id, current_title, current_job_description, " +
            "current_job_location, current_job_location_radius, " +
            "current_employment_type, years_in_current_position, " +
            "years_at_current_company (0.5 = 6 months); current employer: " +
            "current_company_industry, current_company_category, " +
            "current_company_size (2-10, 11-50, 51-200, 201-500, 501-1000, " +
            "1001-5000, 5001-10000, 10001+), current_company_has_funding, " +
            "current_company_funding_stage (seed_round, series_a, ...), " +
            "current_company_total_funding_usd, current_company_investor, " +
            "current_company_hiring (true), current_company_hiring_for " +
            "(title of an open job), current_company_jobs_posted_days " +
            "(published in the last N days), current_company_technology " +
            "(Salesforce, Snowflake, ...), " +
            "current_company_technology_category (lowercase: crm, payroll, " +
            "...); past jobs: past_company, past_company_id, past_title, " +
            "past_job_description, past_company_industry, " +
            "past_company_size, past_employment_type, " +
            "years_at_past_company, past_job_start_year, past_job_end_year; " +
            "skill; school, degree, degree_level, field_of_study, " +
            "education_start_year, education_end_year; language, " +
            "language_iso, language_proficiency; certification, " +
            "certification_authority; years_of_experience, num_total_jobs, " +
            "is_currently_employed. Titles are free-form, so match the part " +
            'that matters with `like` ("software engineer") rather than ' +
            "an exact title. Returns up to 5000 profiles per page (id, " +
            "name, headline, location, experience, education, skills); " +
            "paginate with offset. Results carry no email or phone: pass a " +
            "result's `id` to /enrich/profile for contact data. To start " +
            "from companies, use /search/companies and filter here on " +
            "current_company_id.",
        docsUrl: "https://docs.dataforb2b.ai/api-reference/search-people",
        categories: ["people-enrichment"],
        notes: [
            "`total` is capped at 10,000; `total_is_capped` is true when " +
            "the real count is higher.",
            "With a current_company_hiring* filter, each profile carries " +
            "`hiring_jobs`: the matching open jobs of its employer.",
        ],
    },
    request: { method: "POST", path: "/search/people" },
    input: {
        schema: {
            // `count` REQUIRED at the binding (design D25): it is the
            // estimate's whole basis.
            body: zSearchPeopleBody.required({ count: true }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "records", amount: 1 },
            label: "people",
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
