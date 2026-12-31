import { z } from "zod";
import {
    SEARCH_FIELDS,
    zJobFilters,
    zProfile,
} from "../../../schema/common.ts";

/** The `search` of a queue: titles and places. */
export const zJobsPipeQueueSearch = z.object({
    titles: z.array(z.string()).min(1).max(20).describe(
        "1 to 20 job titles.",
    ),
    locations: z.array(z.string()).max(20).optional().describe(
        "Up to 20 places.",
    ),
    remote: z.boolean().optional().describe(
        "true for remote roles only, false to leave them out.",
    ),
    postedWithinDays: z.number().int().min(1).optional().describe(
        "Only postings this recent.",
    ),
    excludeCompanies: z.array(z.string()).max(100).optional().describe(
        "Up to 100 company names to leave out.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "How many jobs to queue, 1 to 100. Default 25.",
    ).optional(),
}).describe("Titles and places to search for.");

/** The queue's `filters`: JobsPipe takes "Any filters POST /v1/jobs/search
 *  takes" but a delta cursor and the CRM status filters, so the job filters
 *  plus search's job_id_or, job_ids and semantic_query. Not
 *  max_per_company: "it is ignored here, and on its own it returns a 400"
 *  (JobsPipe, 2026-12-24). Not in `zJobFilters`, which agentic search and
 *  plan share. */
const zQueueFilters = zJobFilters.extend({
    job_id_or: SEARCH_FIELDS.job_id_or,
    job_ids: SEARCH_FIELDS.job_ids,
    semantic_query: SEARCH_FIELDS.semantic_query,
});

/** JobsPipe `POST /v1/apply/queue` request fields (the vendor's OpenAPI of
 *  2026-12-20). The body takes exactly one of `search` or `filters`: the
 *  binding makes one arm of each. */
export const zJobsPipeQueueFields = z.strictObject({
    profile: zProfile,
    search: zJobsPipeQueueSearch.optional(),
    filters: zQueueFilters.optional().describe(
        "Any /jobs/search filters instead of search. Not taken here: the " +
            "CRM status filters, delta_cursor and max_per_company, and " +
            "search's paging, ordering and output keys (limit, offset, " +
            "page, cursor, order_by, include_total_results, " +
            "include_technologies); the queue's own limit sits beside " +
            "filters. Only open postings are queued. The filters must " +
            "select postings: exclusions or a date window alone are a 400.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "How many jobs to queue with filters, 1 to 100. Default 25.",
    ).optional(),
    applied: z.array(z.string()).max(5000).optional().describe(
        "Links or job ids already applied to. They are left out of the " +
            "queue and not charged.",
    ),
});
