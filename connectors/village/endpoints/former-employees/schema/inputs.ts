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
 * POST /v2/people/former-employees body: the vendor mirror (openapi.json
 * `find_former_employees`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindFormerEmployeesBody = z.object({
    ...companyFields,
    title: zTitle.optional(),
    department: zDepartment.optional(),
    seniority: zSeniority.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
