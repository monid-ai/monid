import { z } from "zod";

/**
 * `GET /search?engine=google_maps` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-maps (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "What to find, e.g. pizza or a business name.",
    ),
    ll: z.string().optional().describe(
        "GPS centre as @latitude,longitude,zoom (e.g. @40.7009973,-73.994778,12z) or @latitude,longitude,metres.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    page: z.number().int().min(1).optional().describe(
        "1-based page of results.",
    ),
    zero_retention: z.boolean().optional().describe(
        "Enterprise only. True keeps no copy of the request or its answer on SearchApi's side.",
    ),
}).strict();
