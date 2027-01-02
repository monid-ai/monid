import { z } from "zod";
import {
    companyFields,
    pageFields,
    placeFields,
    zDepartment,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/recruiters body: the vendor mirror (openapi.json
 * `find_recruiters`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindRecruitersBody = z.object({
    ...companyFields,
    title: zTitle.optional(),
    department: zDepartment.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
