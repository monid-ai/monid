import { z } from "zod";
import {
    JOB_FILTER_FIELDS,
    zPageLimit,
    zSearchCursor,
} from "../../../schema/common.ts";

/** JobsPipe `POST /v1/jobs/companies` request body: the job filters and
 *  the company ranking's own fields (the vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeHiringCompaniesBody = z.strictObject({
    ...JOB_FILTER_FIELDS,
    limit: zPageLimit("companies", 25),
    offset: z.number().int().min(0).max(10000).optional().describe(
        "Companies to skip.",
    ),
    page: z.number().int().min(0).optional().describe(
        "Page index (alternative to offset).",
    ),
    cursor: zSearchCursor,
    include_total_results: z.boolean().optional().describe(
        "Include the total match count in metadata.total_results.",
    ),
    order_by: z.enum(["jobs", "last_posted", "employees"]).optional()
        .describe(
            "Sort by matching jobs, by newest matching posting, or by " +
                "employees. Groups sort by their subtree.",
        ),
    parent: z.string().regex(/^[A-Za-z0-9]{20}$/).optional().describe(
        "A group's LEI from a previous response: returns only that group's " +
            "companies, as its children.",
    ),
    known_company_only: z.boolean().optional().describe(
        "Only companies with a verified company profile. Leaves out job " +
            "boards and aggregators that post jobs under their own name. " +
            "Default false.",
    ),
});
