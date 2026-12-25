import { z } from "zod";
import {
    companyFields,
    educationFields,
    pageFields,
    placeFields,
    schoolFields,
    zDepartment,
    zSeniority,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/alumni body: the vendor mirror (openapi.json
 * `find_alumni`, 2026-12-22). Village takes exactly one of
 * school and school_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindAlumniBody = z.object({
    ...schoolFields,
    ...educationFields,
    ...companyFields,
    title: zTitle.optional(),
    department: zDepartment.optional(),
    seniority: zSeniority.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
