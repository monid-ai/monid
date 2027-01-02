import { z } from "zod";
import { pageFields } from "../../../schema/finders.ts";

/**
 * POST /v2/people/find body: the vendor mirror (openapi.json
 * `find_people`, 2026-12-22). The binding
 * requires `limit`.
 */
export const zFindPeopleBody = z.object({
    filters: z.record(z.string(), z.any()).describe(
        "Structured filters, at least one; multi-value keys take an " +
            "array. The same keys as Village People Search, e.g. " +
            "{companyDomain: ['stripe.com'], seniority: ['VP'], " +
            "department: ['Sales']}. Full list: " +
            "https://docs.village.ai/api-reference/people/find-people",
    ),
    limit: pageFields.limit,
    cursor: z.string().min(1).max(65_536).describe(
        "pagination.cursor from the previous page, sent back " +
            "unchanged with the same filters.",
    ).optional(),
}).strict();
