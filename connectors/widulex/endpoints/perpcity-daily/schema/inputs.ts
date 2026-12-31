import { z } from "zod";

/** Mirror of the widulex MCP tool `perpcity_daily` input schema. */
export const zPerpcityDailyBody = z.object({
    from: z.string().describe(
        "Start day YYYY-MM-DD (inclusive).",
    ).optional(),
    to: z.string().describe(
        "End day YYYY-MM-DD (inclusive).",
    ).optional(),
    limit: z.number().int().min(1).max(400).describe(
        "Return at most the last N matching days, default 30, max 400.",
    ).optional(),
});
