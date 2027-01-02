import { z } from "zod";
import { zCompanyFilterGroup, zOffset } from "../../../schema/filters.ts";

/** POST /search/companies request body (docs "Request Body"). */
export const zSearchCompaniesBody = z.object({
    filters: zCompanyFilterGroup.optional(),
    offset: zOffset.optional(),
    count: z.number().int().min(1).max(1000).optional().describe(
        "Results to return, 1-1000. Vendor default 25.",
    ),
});
