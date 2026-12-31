import { z } from "zod";

export const zMarketHeatQuery = z.object({
    period: z.enum(["week", "month", "quarter", "half", "year"]).optional()
        .describe("Period to count; defaults to month."),
}).strict();
