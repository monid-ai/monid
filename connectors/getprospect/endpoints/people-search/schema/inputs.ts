import { z } from "zod";
import { zPeopleFilters } from "../../../schema/filters.ts";

/** POST /people/search body (api.getprospect.com/openapi.json, 2026-12-31),
 *  without `enrich_email` and `enrich_phone` (see endpoint.ts). */
export const zPeopleSearchBody = z.object({
    filters: zPeopleFilters.extend({
        max_person_per_company: z.number().int().min(1).max(100).describe(
            "At most this many people of one company.",
        ).optional(),
    }).describe("At least one include filter."),
    sort_by: z.enum([
        "person_first_name",
        "person_last_name",
        "person_seniority",
        "person_job_title",
        "person_country",
        "person_email_available",
        "company_name",
        "company_employee_count",
        "company_industry",
        "company_country",
        "company_founded",
        "company_type",
        "company_business_type",
        "company_revenue_stream",
    ]).describe(
        "Sort key. Default: most followed first. Ignored above 500,000 " +
            "matches.",
    ).optional(),
    sort_direction: z.enum(["asc", "desc"]).describe(
        "Sort direction, with sort_by.",
    ).optional(),
    page: z.number().int().min(1).describe("Page number. Default 1.")
        .optional(),
    per_page: z.literal([25, 50, 100]).describe(
        "Results per page: 25, 50 or 100.",
    ).optional(),
}).strict();
