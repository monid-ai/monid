import { z } from "zod";

/**
 * `GET /search?engine=google_maps_reviews` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-maps-reviews (D25).
 */
export const zQuery = z.object({
    place_id: z.string().optional().describe(
        "Google place id; send place_id or data_id.",
    ),
    data_id: z.string().optional().describe(
        "Google Maps data id, as returned by the Google Maps tool; send place_id or data_id.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    topic_id: z.string().optional().describe(
        "A topic id from the answer's `topics`, to filter reviews.",
    ),
    sort_by: z.enum([
        "most_relevant",
        "newest",
        "highest_rating",
        "lowest_rating",
    ]).optional().describe(
        "Sort reviews by specified criteria.",
    ),
    num: z.number().int().min(1).max(20).optional().describe(
        "Number of reviews to return per page.",
    ),
    next_page_token: z.string().optional().describe(
        "The `pagination.next_page_token` of the previous answer, to get the next page.",
    ),
}).strict();
