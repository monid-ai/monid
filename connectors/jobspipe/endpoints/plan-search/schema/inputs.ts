import { z } from "zod";
import { zJobFilters } from "../../../schema/common.ts";

/** JobsPipe `POST /v1/jobs/plan` request body (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipePlanBody = z.strictObject({
    query: z.string().min(3).max(500).describe(
        'The hiring question in plain language, e.g. "senior backend ' +
            'engineer in Berlin, visa sponsorship, hybrid ok".',
    ),
    filters: zJobFilters.optional().describe(
        "Filters already decided, in the filter names of /jobs/search " +
            "(job_country_code_or, city_or, remote, posted_at_max_age_days, " +
            "company_name_not, ...). They are kept on every planned search. " +
            "The date filters take a date (YYYY-MM-DD) or an ISO 8601 " +
            "datetime.",
    ),
});
