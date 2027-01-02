import { z } from "zod";

/** GET /facebook/post-search query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zFacebookPostSearchQueryParams = z.object({
    q: z.string().min(1).max(200).describe(
        "Words to search public Facebook posts for (`electric bikes`). " +
            "Required for the first page; later pages need only `cursor`.",
    ).optional(),
    sort: z.enum(["top", "recent"]).describe(
        "`top`: Facebook's relevance order (the default); `recent`: the " +
            "latest posts, which Facebook does not put in strict order.",
    ).optional(),
    date_from: z.string().min(1).describe(
        "Only posts from this day on, a date (`2026-11-01`) or an age (`30 " +
            "days`, `2w`, `3 months`).",
    ).optional(),
    date_to: z.string().min(1).describe(
        "Only posts up to this day, a date (`2026-11-30`) or an age (`7 " +
            "days`).",
    ).optional(),
    cursor: z.string().min(1).max(8000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page.",
    ).optional(),
}).strict();
