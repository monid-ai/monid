import { z } from "zod";

export const zAcquirersHistoryQuery = z.object({
    country: z.enum(["KR", "US", "JP"]).describe(
        "Country of the acquirer's filings.",
    ),
    name: z.string().min(1).describe(
        "Exact acquirer name as returned by Find Acquirer.",
    ),
}).strict();
