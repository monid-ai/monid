import { z } from "zod";

export const zBody = z.object({
    domain: z.string().min(3).max(2048).describe(
        "A public website, such as example.com.",
    ),
    max_pages: z.number().int().min(1).max(25).optional().describe(
        "Most pages to read. 10 when omitted.",
    ),
    response_format: z.enum(["concise", "detailed"]).optional(),
}).strict();
