import { z } from "zod";
import { zNames, zPaging, zRange } from "../../../schema/common.ts";

/** POST /companies/search body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.object({
    filters: z.object({
        name: z.string().min(2).max(200).describe(
            "The start of the company name.",
        ).optional(),
        countries: zNames("Headquarters countries."),
        industries: zNames("FSOME industry names, e.g. 'Software & Internet'."),
        keywords: zNames("What the company does, e.g. 'robotics'."),
        employees: zRange("Number of employees, e.g. {min: 51, max: 200}."),
    }).strict(),
    ...zPaging,
}).strict();
