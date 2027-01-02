import { z } from "zod";

/** GET /instagram/reels-search query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zInstagramReelsSearchQueryParams = z.object({
    query: z.string().min(1).max(300).describe(
        "The topic, such as `gut health`. Required for the first page; " +
            "later pages need only `cursor`.",
    ).optional(),
    date_posted: z.enum(["last-week", "last-month", "last-year"]).describe(
        "Prefers reels of this time. A hint for the search, not a strict " +
            "filter.",
    ).optional(),
    cursor: z.string().min(1).max(7000).describe(
        "The `next_cursor` of the page before. It holds the whole call: " +
            "the next page needs nothing else.",
    ).optional(),
}).strict();
