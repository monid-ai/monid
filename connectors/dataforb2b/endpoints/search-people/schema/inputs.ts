import { z } from "zod";
import { zOffset, zPeopleFilterGroup } from "../../../schema/filters.ts";

/** POST /search/people request body (docs "Request Body"). */
export const zSearchPeopleBody = z.object({
    filters: zPeopleFilterGroup.optional(),
    offset: zOffset.optional(),
    count: z.number().int().min(1).max(5000).optional().describe(
        "Results to return, 1-5000. Vendor default 25.",
    ),
    rank_query: z.string().max(4000).optional().describe(
        "Orders the matches by relevance to this text and adds a " +
            "`relevance_score` (0-1) to each. Keep it to a line of key " +
            "terms or one to three sentences on role and domain, in the " +
            "language of the profiles; express seniority, country and " +
            "exclusions as filters.",
    ),
    max_per_company: z.number().int().min(1).max(25).optional().describe(
        "At most this many profiles of one current employer at the front " +
            "of the results, 1-25. The others move further down; none is " +
            "dropped.",
    ),
});
