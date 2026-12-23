import { z } from "zod";
import { zJobFilters, zProfile } from "../../../schema/common.ts";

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

/** JobsPipe `POST /v1/apply/queue` request fields (the vendor's OpenAPI of
 *  2026-12-20). The body takes exactly one of `search` or `filters`: the
 *  binding makes one arm of each. */
export const zJobsPipeQueueFields = z.strictObject({
    profile: zProfile,
    search: zJobsPipeQueueSearch.optional(),
    filters: zJobFilters.optional().describe(
        "Any /jobs/search filters instead of search. Only open postings " +
            "are queued. The filters must select postings: exclusions or a " +
            "date window alone are a 400.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "How many jobs to queue with filters, 1 to 100. Default 25.",
    ).optional(),
    applied: z.array(z.string()).max(5000).optional().describe(
        "Links or job ids already applied to. They are left out of the " +
            "queue and not charged.",
    ),
});
