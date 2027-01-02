import { z } from "zod";
import { zPeopleFilters } from "../../../schema/filters.ts";

/** POST /people/count body (api.getprospect.com/openapi.json, 2026-12-31). */
export const zPeopleCountBody = z.object({
    filters: zPeopleFilters.describe("At least one include filter."),
    group_by: z.array(z.enum(["country", "department", "seniority"])).max(3)
        .describe("Break the total down by these.").optional(),
    pivot: z.boolean().describe(
        "true: one row per combination of the group_by values, which must " +
            "be at least two. Default false: one breakdown each.",
    ).optional(),
    country_limit: z.number().int().min(1).max(250).describe(
        "How many countries to list, at most 100 with pivot. Default 50.",
    ).optional(),
}).strict();
