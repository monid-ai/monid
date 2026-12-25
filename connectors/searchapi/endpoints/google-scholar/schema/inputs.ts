import { z } from "zod";

/**
 * `GET /search?engine=google_scholar` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-scholar (D25).
 */
export const zQuery = z.object({
    q: z.string().optional().describe(
        "The search query, required unless cites or cluster is set.",
    ),
    cites: z.string().optional().describe(
        "An article id, to list the documents citing it.",
    ),
    cluster: z.string().optional().describe(
        "An article id, to list its versions.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    lr: z.string().optional().describe(
        "Restricts results to languages, e.g. lang_en.",
    ),
    filter: z.enum(["0", "1"]).optional().describe(
        "0 turns off Google's duplicate-content and host-crowding filters.",
    ),
    as_ylo: z.number().int().min(1900).optional().describe(
        "Start year filter (YYYY format).",
    ),
    as_yhi: z.number().int().min(1900).optional().describe(
        "End year filter (YYYY format).",
    ),
    scisbd: z.enum(["0", "1", "2"]).optional().describe(
        "Sort and filter mode.",
    ),
    as_vis: z.enum(["0", "1"]).optional().describe(
        "Citations filter.",
    ),
    as_rr: z.enum(["0", "1"]).optional().describe(
        "Review articles filter.",
    ),
    as_sdt: z.string().optional().describe(
        "Patent and US court filter.",
    ),
    source: z.string().optional().describe(
        "Filter results by source.",
    ),
    num: z.number().int().min(1).max(20).optional().describe(
        "Results per page.",
    ),
    page: z.number().int().min(1).optional().describe(
        "1-based page of results.",
    ),
}).strict();
