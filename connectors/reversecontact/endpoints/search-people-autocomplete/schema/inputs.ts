import { z } from "zod";

/** POST /v2/search/people/auto-completion-fields body (public v2,
 *  2026-12). Fields read from the profiles answer from 2 characters, job
 *  titles and company names from 3, the closed lists (industry,
 *  countryCode, area) from 1; a shorter query answers 422, free. */
export const zSearchPeopleAutocompleteBody = z.object({
    field: z.enum([
        "skills",
        "languages",
        "positionTitle",
        "currentPositionTitle",
        "companyName",
        "currentCompanyName",
        "schoolName",
        "city",
        "region",
        "industry",
        "countryCode",
        "area",
    ]).describe("The People Search filter to complete."),
    query: z.string().min(1).max(100).describe(
        "What you have so far, e.g. 'softw' for industry or 'head of gr' " +
            "for positionTitle. At least 3 characters for job titles and " +
            "company names, 2 for the other profile fields, 1 for " +
            "industry, countryCode and area.",
    ),
    limit: z.number().int().min(1).max(25).describe(
        "Maximum values returned, 10 by default.",
    ).optional(),
}).strict();
