import { z } from "zod";
import {
    pageFields,
    placeFields,
    zDepartment,
    zFinderPersonUrl,
    zSeniority,
    zTitle,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/colleagues body: the vendor mirror (openapi.json
 * `find_colleagues`, 2026-12-22). The binding
 * requires `limit`.
 */
export const zFindColleaguesBody = z.object({
    linkedin_url: zFinderPersonUrl,
    company_linkedin_url: z.string().min(1).max(1000).describe(
        "Which current company, when the person has more than one: " +
            "its LinkedIn URL.",
    ).optional(),
    title: zTitle.optional(),
    department: zDepartment.optional(),
    seniority: zSeniority.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
