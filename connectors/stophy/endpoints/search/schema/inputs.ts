import { z } from "zod";

/** `/v1/search` request body. */
export const zSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to search for.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "Results to return (vendor default 10).",
    ).optional(),
}).strict();
