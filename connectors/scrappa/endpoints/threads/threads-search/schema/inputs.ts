import { z } from "zod";

/** `GET /threads/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zThreadsSearchQueryParams = z.object({
    query: z.string().min(1).max(120).describe(
        "Search text, or a hashtag with a leading #.",
    ),
}).strict();
