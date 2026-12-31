import { z } from "zod";
import { zCompanyFilters } from "../../../schema/filters.ts";

/** POST /companies/search body (api.getprospect.com/openapi.json,
 *  2026-12-31). */
export const zCompaniesSearchBody = z.object({
    filters: zCompanyFilters.describe("At least one include filter."),
    sort_by: z.enum([
        "company_name",
        "company_employee_count",
        "company_industry",
        "company_country",
        "company_founded",
    ]).describe("Sort key.").optional(),
    sort_direction: z.enum(["asc", "desc"]).describe(
        "Sort direction, with sort_by.",
    ).optional(),
    page: z.number().int().min(1).describe("Page number. Default 1.")
        .optional(),
    per_page: z.literal([25, 50, 100]).describe(
        "Results per page: 25, 50 or 100.",
    ).optional(),
}).strict();
