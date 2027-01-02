import { z } from "zod";

/** POST /search/suggest body (api.getprospect.com/openapi.json,
 *  2026-12-31). The vendor's `person` and `company` types look records up by
 *  name instead of giving a filter value, so they are not offered. */
export const zSearchSuggestBody = z.object({
    type: z.enum([
        "location",
        "job_title",
        "industry",
        "company_keywords",
        "technology",
    ]).describe("Which filter the values are for."),
    query: z.string().max(100).describe(
        "The first letters, e.g. aust. Leave out to browse the most common " +
            "values.",
    ).optional(),
    limit: z.number().int().min(1).max(25).describe(
        "How many values to return. Default 10.",
    ).optional(),
}).strict();
