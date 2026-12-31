import { z } from "zod";

export const zMarketDealsQuery = z.object({
    country: z.enum(["KR", "US", "JP"]).optional().describe(
        "Country of the filing.",
    ),
    limit: z.number().int().min(1).max(40).optional().describe(
        "Rows, 1 to 40; defaults to 20.",
    ),
}).strict();
