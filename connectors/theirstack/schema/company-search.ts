import { z } from "zod";

/**
 * `POST /v1/companies/search` and `POST /v1/companies/search/count` body.
 *
 * GENERATED from TheirStack's published OpenAPI document
 * (https://api.theirstack.com/openapi.json, read 2026-12-07) and kept
 * faithful to it (design D25): optionality only, no defaults, the
 * vendor's own descriptions. Left out on purpose:
 *   - deprecated fields;
 *   - fields that read the TheirStack account behind the key (what it
 *     revealed, its company lists, its CRM statuses): on a broker that
 *     one account is shared by every caller;
 *   - internal keys (`job_export_key_or`, the technographics
 *     `company_id`, which the docs reserve for the app).
 */

const zColumnSortCompanySearch = z.strictObject({
    desc: z.boolean().describe(
        "Whether to order by descending or ascending values",
    ).optional(),
    field: z.enum([
        "relevance",
        "name",
        "num_jobs",
        "num_jobs_last_30_days",
        "num_jobs_found",
        "employee_count",
        "alexa_ranking",
        "founded_year",
        "annual_revenue_usd",
        "total_funding_usd",
        "last_funding_round_date",
        "confidence",
        "jobs",
        "first_date_found",
    ]).describe(
        "Order the results by one of these fields. Use 'relevance' (recommended) for the fastest, automatically optimized sort based on your filters.",
    ),
});

const zWorkplaceType = z.enum(["on_site", "hybrid", "remote"]);

const zJobLocationFilter = z.strictObject({
    id: z.number().int().nullable().describe(
        "Filter by location id. You can discover all the locations from the locations catalog endpoint [GET /v0/catalog/locations](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_locations_v0)",
    ).optional(),
});

const zCommitment = z.enum([
    "full_time",
    "part_time",
    "temporary",
    "internship",
    "contract",
    "freelance",
    "co_founder",
    "apprenticeship",
    "seasonal",
    "volunteer",
    "other",
]);

const zJobFilters = z.strictObject({
    job_title_or: z.array(z.string()).describe(
        'Keyword-based patterns to match job titles. Case-insensitive. Returns jobs whose title contains all the words in any of the patterns, in any order. For example, `marketing vp` matches titles such as `VP of Marketing` or `Marketing VP, EMEA`. Passing `["software engineer", "data scientist"]` returns jobs matching either pattern. A value with a comma returns a 422: remove the comma, or pass separate titles as separate items. Accounts already sending commas have until December 8, 2026.',
    ).optional(),
    job_title_not: z.array(z.string()).describe(
        "Keyword-based patterns to exclude job titles. Case-insensitive. Excludes jobs whose title contains all the words in any of the patterns, in any order. For example, `marketing vp` excludes titles such as `VP of Marketing` or `Marketing VP, EMEA`. A value with a comma returns a 422: remove the comma, or pass separate titles as separate items. Accounts already sending commas have until December 8, 2026.",
    ).optional(),
    job_title_pattern_and: z.array(z.string()).describe(
        "Regex patterns to match job titles. Case-insensitive. Only jobs with title that match all of these patterns will be returned.",
    ).optional(),
    job_title_pattern_or: z.array(z.string()).describe(
        "Regex patterns to match job titles. Case-insensitive. Jobs whose job title matches any of the patterns will be returned.",
    ).optional(),
    job_title_pattern_not: z.array(z.string()).describe(
        "Regex patterns to match job titles. Case-insensitive. Jobs whose job title doesn't match any of the patterns will be returned.",
    ).optional(),
    job_country_code_or: z.array(z.string()).describe(
        "2-letter ISO country code of the location of the job. Can pass more than 1",
    ).optional(),
    job_country_code_not: z.array(z.string()).describe(
        "2-letter ISO country code of the location of the job. Can pass more than 1. Will exclude jobs from these countries",
    ).optional(),
    posted_at_max_age_days: z.number().int().nullable().describe(
        "Date posted max age in days. If 0, only return jobs posted today. If 1, from today and yesterday, etc.",
    ).optional(),
    posted_at_min_age_days: z.number().int().nullable().describe(
        "Date posted min age in days. If 1, only return jobs posted until yesterday. If 30, until 30 days ago, etc. Combine it with `posted_at_max_age_days` for a range that moves with today: `posted_at_max_age_days: 90` and `posted_at_min_age_days: 30` return jobs posted between 90 and 30 days ago.",
    ).optional(),
    posted_at_gte: z.string().nullable().describe(
        "ISO 8601 date string (yyyy-mm-dd). Only jobs published in this date or after will be returned. A datetime is accepted too and only its date in UTC is used.",
    ).optional(),
    posted_at_lte: z.string().nullable().describe(
        "ISO 8601 date string (yyyy-mm-dd). Only jobs published in this date or before will be returned. A datetime is accepted too and only its date in UTC is used.",
    ).optional(),
    discovered_at_max_age_days: z.number().int().nullable().describe(
        "If 0, only return jobs added to our database in the current day. If 1, from today and yesterday, etc. Counts as the required date filter. Without a `posted_at_*` filter, we only search jobs posted up to 90 days before this window starts. Jobs are stored by posting date, so a search needs a posting date range to run fast, and someone asking for jobs we found recently rarely wants postings from months earlier. Jobs we found more than 90 days after they were posted, mostly older postings from sources we just added, are left out. Send `posted_at_gte` too to include them.",
    ).optional(),
    discovered_at_min_age_days: z.number().int().nullable().describe(
        "If 1, only return jobs discovered by TheirStack until yesterday. If 2, until 2 days ago, etc. Counts as the required date filter. Without a `posted_at_*` filter, we also limit the posting date to the same day, since a job is never posted after we find it.",
    ).optional(),
    discovered_at_gte: z.string().nullable().describe(
        "Only jobs discovered by TheirStack on this date or datetime or after will be returned. In UTC timezone. Counts as the required date filter. Without a `posted_at_*` filter, we only search jobs posted up to 90 days before this window starts. Jobs are stored by posting date, so a search needs a posting date range to run fast, and someone asking for jobs we found recently rarely wants postings from months earlier. Jobs we found more than 90 days after they were posted, mostly older postings from sources we just added, are left out. Send `posted_at_gte` too to include them.",
    ).optional(),
    discovered_at_lte: z.string().nullable().describe(
        "Only jobs discovered by TheirStack on this date or datetime or before will be returned. In UTC timezone. Counts as the required date filter. Without a `posted_at_*` filter, we also limit the posting date to the same day, since a job is never posted after we find it.",
    ).optional(),
    job_description_pattern_or: z.array(z.string()).describe(
        "Regex patterns to look for in job descriptions. Matches jobs whose description matches ANY pattern. Case-sensitive; start a pattern with (?i) for case-insensitive matching. Regex description searches do not use the word/phrase text index and are slower across large posting windows: for literal whole words or phrases, use job_description_contains_or, which is faster in most cases.",
    ).optional(),
    job_description_pattern_not: z.array(z.string()).describe(
        "Regex patterns to exclude from job descriptions. Excludes jobs whose description matches ANY pattern. Case-sensitive; start a pattern with (?i) for case-insensitive matching. Regex description searches do not use the word/phrase text index and are slower across large posting windows: to exclude literal whole words or phrases, use job_description_contains_not, which is faster in most cases.",
    ).optional(),
    job_description_pattern_and: z.array(z.string()).describe(
        "Regex patterns that must ALL match the job description (AND logic). Case-sensitive; start a pattern with (?i) for case-insensitive matching. Regex description searches do not use the word/phrase text index and are slower across large posting windows. For literal whole words or phrases, prefer job_description_contains_or, which is faster in most cases but matches ANY entry (OR); there is no job_description_contains_and filter.",
    ).optional(),
    job_description_contains_or: z.array(z.string()).describe(
        "Recommended filter for searching job descriptions. Pass literal whole words or phrases, not regex. Matches ANY entry (OR); words within a phrase must be adjacent and in order. Whole words only: 'quality' does not match 'inequality'. Uses the word/phrase text index when indexed description search is enabled: case and accents are folded, punctuation separates tokens, and 'C++', 'C#' and 'C' remain distinct. With legacy search enabled, case and punctuation handling can differ. Use job_description_contains_not for exclusions. Does not support wildcards, proximity or AND across entries. Pass each word or phrase as it is, without quotes: wrapping quotes are removed. A value with a comma returns a 422: remove the comma, or pass separate words as separate items. Accounts already sending commas have until December 8, 2026.",
    ).optional(),
    job_description_contains_not: z.array(z.string()).describe(
        "Exclude jobs whose descriptions contain ANY of these literal whole words or phrases. Uses the same word/phrase matching as job_description_contains_or, including adjacent words in order. Pass plain text, not regex. Uses the indexed description representation when enabled; exclusions alone can still scan many jobs. Indexed matching folds case and accents and treats punctuation as token boundaries; legacy search can handle case and punctuation differently. Pair with job_description_contains_or for positive matches. An exclusion removes the whole job, even if a positive term also matches. Pass each word or phrase as it is, without quotes: wrapping quotes are removed. A value with a comma returns a 422: remove the comma, or pass separate words as separate items. Accounts already sending commas have until December 8, 2026.",
    ).optional(),
    workplace_types_or: z.array(zWorkplaceType).nullable().describe(
        "Filter jobs by workplace type. Returns jobs that match any of the specified workplace types. `on_site` matches jobs that are neither hybrid nor remote. If no values are provided or an empty list is sent, jobs are not filtered by workplace type.",
    ).optional(),
    job_id_or: z.array(z.number().int()).describe(
        "Get jobs with these IDs only.",
    ).optional(),
    job_id_not: z.array(z.number().int()).describe(
        "Exclude jobs with these IDs.",
    ).optional(),
    job_seniority_or: z.array(
        z.enum(["c_level", "staff", "senior", "junior", "mid_level"]),
    ).describe(
        "Will return jobs where the seniority is any of the ones passed here",
    ).optional(),
    min_salary_usd: z.number().nullable().describe(
        "Minimum annual salary in USD. For example, 100000 means $100,000.",
    ).optional(),
    max_salary_usd: z.number().nullable().describe(
        "Maximum annual salary in USD. For example, 150000 means $150,000.",
    ).optional(),
    job_technology_slug_or: z.array(z.string()).describe(
        "Will return jobs where any of these technologies appear. Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`. If you pass more than one technology, we will return jobs that mention at least one of them.",
    ).optional(),
    job_technology_slug_not: z.array(z.string()).describe(
        "Will return jobs where none of these technologies appear. Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`.",
    ).optional(),
    job_technology_slug_and: z.array(z.string()).describe(
        "Will return jobs where all of these technologies appear. Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`.",
    ).optional(),
    job_keyword_slug_or: z.array(z.string()).describe(
        "Will return jobs where any of these keyword slugs appear. Case sensitive. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    job_keyword_slug_and: z.array(z.string()).describe(
        "Will return jobs where all of these keyword slugs appear. Case sensitive. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    job_keyword_slug_not: z.array(z.string()).describe(
        "Will return jobs where none of these keyword slugs appear. Case sensitive. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    job_location_or: z.array(zJobLocationFilter).describe(
        'Filter jobs by location. Returns jobs whose locations match ANY of the specified location criteria. Each location criteria is specified using a JobLocationFilter object such as `{"id": 5128581}`; a bare id (`5128581`) is accepted too. Location names are not: find the ids with the [locations catalog endpoint](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_locations_v0).',
    ).optional(),
    job_location_not: z.array(zJobLocationFilter).describe(
        'Filter jobs by location. Returns jobs whose locations DO NOT match ANY of the specified location criteria. Each location criteria is specified using a JobLocationFilter object such as `{"id": 5128581}`; a bare id (`5128581`) is accepted too. Location names are not: find the ids with the [locations catalog endpoint](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_locations_v0).',
    ).optional(),
    url_domain_or: z.array(z.string()).describe(
        "Include jobs only if their URL domain (from `url` or `source_url`) is in the provided case-insensitive list. For example, ['greenhouse.io', 'workable.com'] will match URLs containing 'greenhouse.io' or 'workable.com'. Refer to our list of sources at https://theirstack.com/en/docs/data/job/sources.",
    ).optional(),
    url_domain_not: z.array(z.string()).describe(
        "Exclude jobs if their URL domain (from `url` or `source_url`) is in the provided case-insensitive list. For example, ['greenhouse.io', 'workable.com'] will exclude URLs containing 'greenhouse.io' or 'workable.com'. Refer to our list of sources at https://theirstack.com/en/docs/data/job/sources.",
    ).optional(),
    easy_apply: z.boolean().nullable().describe(
        "If True, only return jobs where the candidate applies inside the job board with their profile there (LinkedIn Easy Apply, Indeed Apply). If False, only return jobs that send the candidate to the company's website or ATS, including jobs published on the company's own ATS. Jobs whose source doesn't say are excluded either way; use easy_apply_or_null to include them.",
    ).optional(),
    easy_apply_or_null: z.boolean().nullable().describe(
        "Same as easy_apply, but also returns jobs whose source doesn't say how to apply.",
    ).optional(),
    employment_statuses_or: z.array(zCommitment).nullable().describe(
        "Filter jobs by employment status. Returns jobs that match any of the specified employment types. If no values are provided or an empty list is sent, all jobs regardless of employment status will be returned.",
    ).optional(),
    is_closed: z.boolean().nullable().describe(
        "If True, only return closed jobs (jobs where TheirStack detected the posting was closed). If False, only return open jobs whose date_posted is within the last 200 days: older jobs are no longer checked and most of them are closed at the source. If None, return all jobs regardless of closure status.",
    ).optional(),
    closed_at_gte: z.string().nullable().describe(
        "ISO 8601 date string (yyyy-mm-dd). Only return jobs closed on this date or after.",
    ).optional(),
    closed_at_lte: z.string().nullable().describe(
        "ISO 8601 date string (yyyy-mm-dd). Only return jobs closed on this date or before.",
    ).optional(),
    property_exists_or: z.array(
        z.enum(["final_url", "hiring_team", "employment_statuses"]),
    ).describe(
        "Return jobs that have any of these fields not null. For example, if you pass ['hiring_team'], it will only return jobs that have a hiring team set.",
    ).optional(),
    property_exists_and: z.array(
        z.enum(["final_url", "hiring_team", "employment_statuses"]),
    ).describe(
        "Return jobs that have all of these fields not null. For example, if you pass ['hiring_team', 'final_url'], it will only return jobs that have both a hiring team and a final_url set.",
    ).optional(),
});

const zKeywordFilters = z.strictObject({
    keyword_slug_or: z.array(z.string()).describe(
        "Return companies that have mentioned any of these keywords (technologies or buying intent topics) in their jobs. Case sensitive. Pass slugs. Check out all keywords at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    keyword_category_slug_or: z.array(z.string()).describe(
        "Return companies that have mentioned any keyword from any of these categories in their jobs. Case sensitive. Pass slugs. Check out all keyword categories at [GET /v1/catalog/keywords/categories](https://theirstack.com/en/docs/api-reference/catalog/list_keyword_categories_v1)",
    ).optional(),
    keyword_parent_category_slug_or: z.array(z.string()).describe(
        "Return companies that have mentioned any keyword from any of these parent categories in their jobs. Case sensitive. Pass slugs. Check out all keyword categories at [GET /v1/catalog/keywords/categories](https://theirstack.com/en/docs/api-reference/catalog/list_keyword_categories_v1)",
    ).optional(),
    max_rank: z.number().int().nullable().describe(
        "The rank measures how common a keyword (technology or buying intent topic) is within its category for a company. The keyword most mentioned among similar ones by a company has a rank of 1, the second 2, etc. Useful to keep only the primary technology or topic of each category.",
    ).optional(),
    min_jobs: z.number().int().nullable().describe(
        "Minimum number of jobs in which each company mentions the keyword (technology or buying intent topic)",
    ).optional(),
    max_jobs: z.number().int().nullable().describe(
        "Maximum number of jobs in which each company mentions the keyword (technology or buying intent topic)",
    ).optional(),
    min_relative_occurrence: z.number().nullable().describe(
        "Minimum value of relative_occurrence_within_category for each keyword (technology or buying intent topic). Higher values increase the probability that the company actually uses the technology or cares about the topic, because a higher share of the mentions within that category are of this keyword.",
    ).optional(),
    first_date_found_gte: z.string().nullable().describe(
        'Only return keywords (technologies or buying intent topics) where the first time they were found was after or on this date. Format: "YYYY-MM-DD"',
    ).optional(),
    first_date_found_lte: z.string().nullable().describe(
        'Only return keywords (technologies or buying intent topics) where the first time they were found was before or on this date. Format: "YYYY-MM-DD"',
    ).optional(),
    last_date_found_gte: z.string().nullable().describe(
        'Only return keywords (technologies or buying intent topics) where the last time they were found was after or on this date. Format: "YYYY-MM-DD"',
    ).optional(),
    last_date_found_lte: z.string().nullable().describe(
        'Only return keywords (technologies or buying intent topics) where the last time they were found was before or on this date. Format: "YYYY-MM-DD"',
    ).optional(),
    confidence_or: z.array(z.enum(["low", "medium", "high"])).describe(
        'Only return keywords (technologies or buying intent topics) detected with any of these confidence levels. Available values: "high", "medium", "low"',
    ).optional(),
});

export const zCompanySearchFilters = z.strictObject({
    expand_technology_slugs: z.array(z.string()).describe(
        "Specify technology slugs to include detailed technology usage information for each company. The response will include a 'technologies_found' field containing metrics like confidence score, ranking, and job count for each specified technology. Note: If a technology is not listed for a company, it means we haven't detected it in that company's jobs. This feature is useful for enriching company data with their technology stack details.",
    ).optional(),
    order_by: z.array(zColumnSortCompanySearch).describe(
        "List of column objects. You can pass several columns to order by, in order of priority. Only `field` is required, `desc` is True by default",
    ).optional(),
    company_name_or: z.array(z.string()).describe(
        "Only return companies that match these names exactly, case-sensitively. This filter acts as an OR filter, so if you pass more than one company name, it will return companies that match any of the names.",
    ).optional(),
    company_name_case_insensitive_or: z.array(z.string()).describe(
        "Only return companies that match these names exactly, case-insensitively.",
    ).optional(),
    company_id_or: z.array(z.string()).describe(
        "Only return companies that match these IDs exactly. This filter acts as an OR filter, so if you pass more than one company ID, it will return companies that match any of the IDs.",
    ).optional(),
    company_id_not: z.array(z.string()).describe(
        "Exclude companies that match these IDs. This filter acts as a NOT filter, so if you pass more than one company ID, it will exclude companies that match any of the IDs.",
    ).optional(),
    company_domain_or: z.array(z.string()).describe(
        "Only return companies that match these domains exactly. It accepts full urls (https://www.google.com/) and emails (andrew@stripe.com). This filter acts as an OR filter, so if you pass more than one company domain, it will return companies that match any of the domains.",
    ).optional(),
    company_domain_not: z.array(z.string()).describe(
        "Only return companies that don't match these domains exactly. It accepts full urls (https://www.google.com/) and emails (andrew@stripe.com).",
    ).optional(),
    company_name_not: z.array(z.string()).describe(
        "Only return companies that don't match these names exactly, case-sensitively.",
    ).optional(),
    company_name_partial_match_or: z.array(z.string()).describe(
        'Company names. Will return companies whose name contains any of the substrings passed here, case-insensitively. For example, if you pass "google", it will return "Google", "Google LLC", "Google Inc", etc.',
    ).optional(),
    company_name_partial_match_not: z.array(z.string()).describe(
        "Company names. Will return companies whose name doesn't contain any of the substrings passed here, case-insensitively. For example, if you pass 'google', it will exclude 'Google', 'Google LLC', 'Google Inc', etc.",
    ).optional(),
    company_linkedin_url_or: z.array(z.string()).describe(
        "Return companies whose LinkedIn page matches any of the values passed here. Both forms of LinkedIn company URL work — the vanity slug (`https://www.linkedin.com/company/google/`) and the numeric company ID (`https://www.linkedin.com/company/1038`) — as do a bare slug (`google`) and a bare numeric ID (`1038`). A numeric value is matched against the company's LinkedIn ID and its slug, so you do not need to know which of the two you are holding. We have a LinkedIn slug for ~26% of companies and a numeric LinkedIn ID for ~14%, so if you have the company's domain, `company_domain_or` matches more often.",
    ).optional(),
    property_exists_or: z.array(z.enum(["domain", "linkedin_url"])).describe(
        "Return companies that have any of these fields not null. For example, if you pass ['domain', 'linkedin_url'], it will return companies that have a domain OR a linkedin_url set.",
    ).optional(),
    property_exists_and: z.array(z.enum(["domain", "linkedin_url"])).describe(
        "Return companies that have all of these fields not null. For example, if you pass ['domain', 'linkedin_url'], it will return companies that have both domain AND linkedin_url set.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Number of results to skip. Required for [offset-based pagination](https://theirstack.com/en/docs/api-reference/pagination). In search, the free plan returns the first 5 pages only, so the offset must stay below 5 times `limit`; paid plans have no cap.",
    ).optional(),
    page: z.number().int().min(0).describe(
        "Page number, starting at 0. Required when using [page-based pagination](https://theirstack.com/en/docs/api-reference/pagination). In search, the free plan returns pages 0 to 4 only; paid plans have no cap.",
    ).optional(),
    limit: z.number().int().min(1).max(500).describe(
        "Number of results per page. In search, up to 25 on the free plan and 500 on paid plans. To get only the totals, use the count endpoint (`POST /v1/jobs/search/count` or `POST /v1/companies/search/count`) instead of a search.",
    ).optional(),
    cursor: z.string().nullable().describe("Cursor for pagination").optional(),
    company_description_pattern_or: z.array(z.string()).describe(
        "Case-insensitive patterns to match in the company description. Will return companies that match any of the patterns.",
    ).optional(),
    company_description_pattern_not: z.array(z.string()).describe(
        "Case-insensitive patterns to match in the company description. Will exclude companies that match any of the patterns.",
    ).optional(),
    company_description_pattern_accent_insensitive: z.boolean().nullable()
        .describe(
            'Set to True to make company description searches accent insensitive. For example, "á" will match "a" as well.',
        ).optional(),
    min_revenue_usd: z.number().int().nullable().describe(
        "Minimum company revenue, in USD",
    ).optional(),
    max_revenue_usd: z.number().int().nullable().describe(
        "Maximum company revenue, in USD",
    ).optional(),
    min_revenue_usd_or_null: z.number().int().nullable().describe(
        "Minimum company revenue, in USD. Also returns companies with unknown revenue.",
    ).optional(),
    max_revenue_usd_or_null: z.number().int().nullable().describe(
        "Maximum company revenue, in USD. Also returns companies with unknown revenue.",
    ).optional(),
    min_employee_count: z.number().int().nullable().describe(
        "Minimum number of employees in a company",
    ).optional(),
    max_employee_count: z.number().int().nullable().describe(
        "Maximum number of employees in a company",
    ).optional(),
    min_employee_count_or_null: z.number().int().nullable().describe(
        "Minimum number of employees in a company. If we don't have company size information, we will return it as well.",
    ).optional(),
    max_employee_count_or_null: z.number().int().nullable().describe(
        "Maximum number of employees in a company. If we don't have company size information, we will return it as well.",
    ).optional(),
    min_funding_usd: z.number().int().nullable().describe(
        "Minimum company funding, in USD",
    ).optional(),
    max_funding_usd: z.number().int().nullable().describe(
        "Maximum company funding, in USD",
    ).optional(),
    funding_stage_or: z.array(z.string()).describe(
        "Funding stages of companies returned. Possible values: ['angel', 'convertible_note', 'debt_financing', 'equity_crowdfunding', 'other', 'private_equity', 'seed', 'series_a', 'series_b', 'series_c', 'series_d', 'series_e', 'series_f', 'series_g', 'series_h', 'venture_round_not_specified', 'series_i', 'series_j', 'undisclosed', 'series_unknown', 'pre_seed', 'post_ipo_secondary', 'post_ipo_equity', 'post_ipo_debt', 'non_equity_assistance', 'late_vc', 'initial_coin_offering', 'growth_equity_vc', 'grant', 'early_vc', 'corporate_round', 'secondary_market', 'product_crowdfunding']",
    ).optional(),
    industry_id_or: z.array(z.number().int()).describe(
        "Industry codes. You can use any of [LinkedIn's Industry Codes V2](https://learn.microsoft.com/en-us/linkedin/shared/references/reference-tables/industry-codes-v2) or [GET /v0/catalog/industries](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_industries_v0)",
    ).optional(),
    industry_id_not: z.array(z.number().int()).describe(
        "Industry ids to exclude. You can use any of [LinkedIn's Industry Codes V2](https://learn.microsoft.com/en-us/linkedin/shared/references/reference-tables/industry-codes-v2) or [GET /v0/catalog/industries](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_industries_v0)",
    ).optional(),
    industry_id_not_or_null: z.array(z.number().int()).describe(
        "Industry ids to exclude. Companies whose industry we don't know are returned as well. You can use any of [LinkedIn's Industry Codes V2](https://learn.microsoft.com/en-us/linkedin/shared/references/reference-tables/industry-codes-v2) or [GET /v0/catalog/industries](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_industries_v0)",
    ).optional(),
    company_tags_or: z.array(z.string()).describe(
        "Return companies that match any of these keywords",
    ).optional(),
    company_type: z.enum(["recruiting_agency", "direct_employer", "all"])
        .nullable().describe("Filter by company type.").optional(),
    company_investors_or: z.array(z.string()).describe(
        "Investors of the company",
    ).optional(),
    company_investors_partial_match_or: z.array(z.string()).describe(
        "Investors of the company. Will return companies for which any of their investors contains any of the substrings passed here. For example, if you pass 'andree', all funds that match it (like 'Andreessen Horowitz', 'Andreessen Horowitz LLC', etc).",
    ).optional(),
    company_technology_slug_or: z.array(z.string()).describe(
        "Return results from companies that have mentioned any of these technologies in their jobs (in job searches, not necessarily in the jobs returned). Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`",
    ).optional(),
    company_technology_slug_and: z.array(z.string()).describe(
        "Return results from companies that have mentioned all of these technologies in their jobs (in job searches, not necessarily in the jobs returned). Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`",
    ).optional(),
    company_technology_slug_not: z.array(z.string()).describe(
        "Return results from companies that haven't mentioned any of these technologies in their jobs. Case sensitive. Pass slugs. Check out all the technologies we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0) with `keyword_type=technology`",
    ).optional(),
    company_keyword_slug_or: z.array(z.string()).describe(
        "Return results from companies that have mentioned any of these keywords in their jobs. Case sensitive. Pass slugs. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    company_keyword_slug_and: z.array(z.string()).describe(
        "Return results from companies that have mentioned all of these keywords in their jobs. Case sensitive. Pass slugs. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    company_keyword_slug_not: z.array(z.string()).describe(
        "Return results from companies that haven't mentioned any of these keywords in their jobs. Case sensitive. Pass slugs. Check out all the keywords we track at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    only_yc_companies: z.boolean().nullable().describe(
        "Only return YC companies",
    ).optional(),
    company_location_pattern_or: z.array(z.string()).describe(
        "Return companies whose city matches any of the patterns passed here. Case insensitive. For example, if you pass 'san francisco', it will return companies whose city is 'San Francisco', 'San Francisco Bay Area', etc.",
    ).optional(),
    company_country_code_or: z.array(z.string()).describe(
        "Return companies whose HQ country code is any of the ones passed here. Pass ISO 3166-1 alpha-2 codes, e.g. US, GB.",
    ).optional(),
    company_country_code_not: z.array(z.string()).describe(
        "Return companies whose HQ country code is not any of the ones passed here. Pass ISO 3166-1 alpha-2 codes, e.g. US, GB.",
    ).optional(),
    company_country_code_not_or_null: z.array(z.string()).describe(
        "Return companies whose HQ country code is not any of the ones passed here. Companies whose country we don't know are returned as well. Pass ISO 3166-1 alpha-2 codes, e.g. US, GB.",
    ).optional(),
    last_funding_round_date_lte: z.string().nullable().describe(
        "Only return companies whose last funding round date is before or on this date. Format: 'YYYY-MM-DD'",
    ).optional(),
    last_funding_round_date_gte: z.string().nullable().describe(
        "Only return companies whose last funding round date is after or on this date. Format: 'YYYY-MM-DD'",
    ).optional(),
    include_total_results: z.boolean().describe(
        "When enabled, calculates and returns `total_results` and `total_companies` fields in the response. WARNING: This significantly slows down responses as it requires reading the entire dataset. Recommended usage: enable only for the initial request to get totals, then disable for subsequent pagination requests. To get only the totals, without any record, use the count endpoint (`POST /v1/jobs/search/count` or `POST /v1/companies/search/count`) instead.",
    ).optional(),
    job_filters: zJobFilters.nullable().describe(
        "Filter companies by the jobs they have posted. Takes the job filters of the job search endpoint and requires a date filter (`posted_at_max_age_days`, `posted_at_min_age_days`, `posted_at_gte`, `posted_at_lte` or a `discovered_at_*` filter). Returns companies with at least one matching job, or at least `min_num_jobs_found` if set.",
    ).optional(),
    min_num_jobs_found: z.number().int().min(1).nullable().describe(
        "Minimum number of jobs matching `job_filters` a company must have to be returned (thresholds the `num_jobs_found` count). Requires `job_filters` with a date filter, so the count is always computed over the date-bounded set of matching jobs.",
    ).optional(),
    tech_filters: zKeywordFilters.nullable().describe(
        "Filter by technologies and buying intent topics detected for the company",
    ).optional(),
});
