import { z } from "zod";
import { zJobFilters } from "../../../schema/common.ts";

/**
 * JobsPipe `POST /v1/jobs/agentic-search` request body (the vendor's
 * OpenAPI of 2026-12-20). `filters` is typed with the /jobs/search filters:
 * JobsPipe ignores unknown keys inside it, and typing it checks every
 * range and keeps the CRM filters out.
 */
export const zJobsPipeAgenticSearchBody = z.strictObject({
    query: z.string().min(2).max(500).describe(
        'What the caller is looking for, in plain language, e.g. "senior ' +
            'backend engineer in Berlin, visa sponsorship, hybrid ok".',
    ),
    filters: zJobFilters.optional().describe(
        "Hard filters applied to every planned search, in the filter names " +
            "of /jobs/search (job_country_code_or, city_or, region_or, " +
            "remote, posted_at_max_age_days, posted_at_gte, posted_at_lte, " +
            "language_or, ...). Paging and ordering keys are not accepted. " +
            "The date filters take a date (YYYY-MM-DD) or an ISO 8601 " +
            "datetime.",
    ),
    limit: z.number().int().min(1).max(25).optional().describe(
        "Postings to return, 1 to 25. Default 10. The price does not " +
            "depend on it.",
    ),
});
