import { z } from "zod";

export const zRegulatoryUpdatesBody = z.object({
    source: z.string().min(1).max(32).optional().describe(
        "Filter by regulator, e.g. 'RBI' or 'SEBI'.",
    ),
    kind: z.string().min(1).max(32).optional().describe(
        "Filter by item kind, e.g. 'press_release', 'notification', 'speech', or 'tender'.",
    ),
    q: z.string().min(1).max(256).optional().describe(
        "Substring search over item titles.",
    ),
    days: z.number().int().min(1).max(90).optional().describe(
        "Lookback window in days (1-90).",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Maximum items to return (1-50).",
    ),
}).strict();
