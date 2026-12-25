import { z } from "zod";

/** `GET /web` query params — the OpenAPI mirror (D25). */
export const zWebSearchQueryParams = z.object({
    query: z.string().regex(/\S/).describe(
        "The search query, e.g. 'latest news on AI'.",
    ),
    start: z.number().int().min(0).max(100).optional().describe(
        "How many results to skip, for paging (vendor default 0). A page " +
            "can hold fewer than 20 results while more follow, so the next " +
            "`start` is this `start` plus the number of results returned.",
    ),
}).strict();
