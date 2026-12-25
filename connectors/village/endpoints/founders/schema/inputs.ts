import { z } from "zod";
import {
    companyFields,
    pageFields,
    placeFields,
    zDepartment,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/founders body: the vendor mirror (openapi.json
 * `find_founders`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindFoundersBody = z.object({
    ...companyFields,
    title: zTitle.optional(),
    department: zDepartment.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
