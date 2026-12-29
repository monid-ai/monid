import { z } from "zod";

/** `/v1/search` request body. */
export const zSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to search for.",
    ),
    limit: z.number().int().min(1).max(10).describe(
        "Results to return (vendor default 10). Stophy takes more, but each further 10 is one more call.",
    ).optional(),
}).strict();
