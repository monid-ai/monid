import { z } from "zod";

export const zBody = z.object({
    url: z.string().min(3).max(2048).optional(),
    html: z.string().min(1).max(200000).optional(),
    text: z.string().min(1).max(50000).optional(),
    sample: z.boolean().describe(
        "Score a built-in example page. Use this when the caller has no " +
            "page yet.",
    ).optional(),
}).strict();
