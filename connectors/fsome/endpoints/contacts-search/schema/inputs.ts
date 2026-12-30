import { z } from "zod";
import { zLevels, zNames, zPaging, zRange } from "../../../schema/common.ts";

/** POST /contacts/search body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.object({
    filters: z.object({
        job_titles: zNames(
            "Job titles to include, any of them, matched as contains.",
        ),
        levels: zLevels,
        person_countries: zNames("Countries the person is in, e.g. 'Germany'."),
        industries: zNames("FSOME industry names, e.g. 'Software & Internet'."),
        company_domains: zNames("Company websites, e.g. 'example.com'."),
        employees: zRange("Number of employees, e.g. {min: 51, max: 200}."),
        has_email: z.boolean().describe("Only people with a work email.")
            .optional(),
        has_mobile: z.boolean().describe("Only people with a mobile number.")
            .optional(),
    }).strict(),
    ...zPaging,
}).strict();
