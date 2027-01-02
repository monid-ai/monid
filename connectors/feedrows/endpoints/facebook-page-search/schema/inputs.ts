import { z } from "zod";

/** GET /facebook/page-search query params, mirrored from
 *  https://feedrows.com/openapi.json (2026-12-30). */
export const zFacebookPageSearchQueryParams = z.object({
    q: z.string().min(1).max(200).describe(
        "Words to search Facebook pages for (`coffee shop`). Required for " +
            "the first page; later pages need only `cursor`.",
    ).optional(),
    cursor: z.string().min(1).max(8000).describe(
        "The `next_cursor` of the previous page, exactly as returned. " +
            "Leave it out for the first page.",
    ).optional(),
}).strict();
