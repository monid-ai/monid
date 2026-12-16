import { z } from "zod";

/**
 * `GET /search?engine=youtube` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/youtube (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "The search query.",
    ),
    sp: z.string().optional().describe(
        "YouTube's filter and paging token, as returned in the previous answer's `pagination`.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
}).strict();
