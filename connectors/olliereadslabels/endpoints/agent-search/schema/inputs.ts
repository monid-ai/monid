import { z } from "zod";

export const zOllieAgentSearchQueryParams = z.object({
    q: z.string().optional().describe(
        "Search query (e.g. 'xylitol', 'eu annex iii', 'pore clogging', 'dose').",
    ),
    limit: z.number().int().min(1).max(20).optional().describe(
        "Maximum number of results to return (1-20, server default 8).",
    ),
    format: z.enum(["markdown", "json", "a2ui"]).optional().describe(
        "Response format: 'json', 'markdown', or 'a2ui'.",
    ),
}).strict();
