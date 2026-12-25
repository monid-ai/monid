import { z } from "zod";
import {
    companyFields,
    pageFields,
    placeFields,
    zDepartment,
    zTitle,
    zTitleTiers,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/decision-makers body: the vendor mirror (openapi.json
 * `find_decision_makers`, 2026-12-22). Village takes exactly one of
 * company_domain and company_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindDecisionMakersBody = z.object({
    ...companyFields,
    title: zTitle.optional(),
    title_tiers: zTitleTiers.optional(),
    department: zDepartment.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
