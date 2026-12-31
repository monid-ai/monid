import { z } from "zod";

export const zAcquirersRankQuery = z.object({
    gics: z.string().regex(/^\d{8}$/).describe(
        "8-digit GICS sub-industry code of the company being sold.",
    ),
    country: z.enum(["KR", "US", "JP"]).describe(
        "Home country of the company being sold.",
    ),
    exclude_pe: z.enum(["true", "false"]).optional().describe(
        "Exclude private equity buyers; defaults to true.",
    ),
    limit: z.number().int().min(1).max(25).optional().describe(
        "Buyers per group, 1 to 25; defaults to 10.",
    ),
}).strict();
