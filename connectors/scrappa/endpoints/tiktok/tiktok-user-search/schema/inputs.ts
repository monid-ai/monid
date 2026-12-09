import { z } from "zod";

/** `GET /tiktok/user/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokUserSearchQueryParams = z.object({
    keywords: z.string().min(1).max(255).describe(
        "Search text for public TikTok users. Use a username fragment, brand name, creator niche, product category, or campaign keyword.",
    ),
    count: z.number().int().min(1).max(50).describe(
        "Number of user matches to return for the page, up to 50.",
    ).optional(),
    /** TikTok returns `cursor` as an integer but reads it as a query
     *  string, so the integer is the same wire value and passes back
     *  unchanged. */
    cursor: z.union([z.string().max(100), z.number().int().min(0)]).describe(
        "Pagination cursor from the previous response. Pass this value with the same `keywords` query when `hasMore` is true.",
    ).optional(),
}).strict();
