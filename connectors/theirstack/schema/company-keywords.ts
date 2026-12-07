import { z } from "zod";

/**
 * `POST /v1/companies/technologies` and `POST /v1/companies/buying_intents` body.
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

const zColumnSortCompanyTechDetails = z.strictObject({
    desc: z.boolean().describe(
        "Whether to order by descending or ascending values",
    ).optional(),
    field: z.enum([
        "jobs",
        "jobs_last_7_days",
        "jobs_last_30_days",
        "jobs_last_180_days",
        "last_date_found",
        "first_date_found",
        "relative_occurrence_within_category",
        "theirstack_score",
        "confidence",
    ]).nullable().describe("Order the results by some of these fields")
        .optional(),
});

export const zTechnographicsFilters = z.strictObject({
    company_name: z.string().nullable().describe(
        "Only return companies that match this name exactly, case-sensitively.",
    ).optional(),
    company_domain: z.string().nullable().describe(
        "Only return companies that match this domain exactly. It accepts full urls (https://www.google.com/) and emails (andrew@stripe.com).",
    ).optional(),
    company_linkedin_url: z.string().nullable().describe(
        "Return companies whose LinkedIn URL matches this URL exactly.",
    ).optional(),
    order_by: z.array(zColumnSortCompanyTechDetails).describe(
        "List of column objects. You can pass several columns to order by, in order of priority. Only `field` is required, `desc` is True by default.",
    ).optional(),
    include_total_results: z.boolean().nullable().describe(
        "When enabled, calculates and returns `total_results` and `total_companies` fields in the response. WARNING: This significantly slows down responses as it requires reading the entire dataset. Recommended usage: enable only for the initial request to get totals, then disable for subsequent pagination requests. To get only the totals, without any record, use the count endpoint (`POST /v1/jobs/search/count` or `POST /v1/companies/search/count`) instead.",
    ).optional(),
    offset: z.number().int().min(0).nullable().describe(
        "Number of results to skip. Required for [offset-based pagination](https://theirstack.com/en/docs/api-reference/pagination).",
    ).optional(),
    page: z.number().int().min(0).nullable().describe(
        "Page number. Required when using [page-based pagination](https://theirstack.com/en/docs/api-reference/pagination).",
    ).optional(),
    limit: z.number().int().min(1).nullable().describe(
        "Number of results per page",
    ).optional(),
    keyword_slug_or: z.array(z.string()).describe(
        "Only return these keywords (technologies or buying intent topics). Case sensitive. Pass slugs. Check out all keywords at [GET /v0/catalog/keywords](https://theirstack.com/en/docs/api-reference/catalog/get_catalog_keywords_v0)",
    ).optional(),
    keyword_category_slug_or: z.array(z.string()).describe(
        "Only return keywords from any of these categories. Case sensitive. Pass slugs. Check out all keyword categories at [GET /v1/catalog/keywords/categories](https://theirstack.com/en/docs/api-reference/catalog/list_keyword_categories_v1)",
    ).optional(),
    keyword_parent_category_slug_or: z.array(z.string()).describe(
        "Only return keywords from any of these parent categories. Case sensitive. Pass slugs. Check out all keyword categories at [GET /v1/catalog/keywords/categories](https://theirstack.com/en/docs/api-reference/catalog/list_keyword_categories_v1)",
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
