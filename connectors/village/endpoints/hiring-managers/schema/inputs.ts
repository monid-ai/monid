import { z } from "zod";
import {
    companyFields,
    pageFields,
    placeFields,
    zDepartment,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/hiring-managers body: the vendor mirror (openapi.json
 * `find_hiring_managers`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindHiringManagersBody = z.object({
    ...companyFields,
    department: zDepartment.describe("The department the manager runs."),
    title: zTitle.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
