import { z } from "zod";
import {
    companyFields,
    pageFields,
    placeFields,
    zDepartment,
    zSeniority,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/employees body: the vendor mirror (openapi.json
 * `find_employees`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindEmployeesBody = z.object({
    ...companyFields,
    title: zTitle.optional(),
    department: zDepartment.optional(),
    seniority: zSeniority.optional(),
    ...placeFields,
    sales_region: z.array(z.enum(["NORAM", "LATAM", "EMEA", "APAC"])).min(1)
        .max(4).describe("Regions of the person's country, any of them.")
        .optional(),
    min_connections: z.number().int().min(0).max(500).describe(
        "At least this many LinkedIn connections.",
    ).optional(),
    hired_within_months: z.number().int().min(1).max(36).describe(
        "Their current role at the company started within this many " +
            "months.",
    ).optional(),
    ...pageFields,
}).strict();
