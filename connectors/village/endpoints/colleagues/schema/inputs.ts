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
        "Which current company, by LinkedIn URL. Without it, the current " +
            "role that started last, which can be a board seat.",
    ).optional(),
    title: zTitle.optional(),
    department: zDepartment.optional(),
    seniority: zSeniority.optional(),
    ...placeFields,
    ...pageFields,
}).strict();
