import { z } from "zod";

export const zAcquirersSearchQuery = z.object({
    q: z.string().min(1).describe("Part of the company name."),
    country: z.enum(["KR", "US", "JP"]).optional().describe(
        "Country of the filings.",
    ),
    limit: z.number().int().min(1).max(25).optional().describe(
        "Rows, 1 to 25; defaults to 10.",
    ),
}).strict();
