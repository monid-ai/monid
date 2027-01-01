import { z } from "zod";

export const zComplianceDeadlinesBody = z.object({
    month: z.string().regex(/^[0-9]{4}-(?:0[1-9]|1[0-2])$/).optional()
        .describe("Month to list deadlines for, formatted as YYYY-MM."),
    category: z.string().min(1).max(64).optional().describe(
        "Optional category filter, e.g. 'gst', 'tds', 'income_tax', or 'roc'.",
    ),
    date: z.iso.date().optional().describe(
        "Optional ISO calendar date (YYYY-MM-DD) for fiscal-year lookup.",
    ),
}).strict();
