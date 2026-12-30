import { z } from "zod";

/** Mirror of the `/section/{act_id}/changes` query string (OpenAPI read
 *  2026-12-13). */
export const zSectionChangesQueryParams = z.object({
    limit: z.number().int().min(1).max(200).optional().describe(
        "Max changes on this page (1-200, default 50).",
    ),
    sinceId: z.number().int().min(0).optional().describe(
        "Only changes with an id greater than this: the cursor for " +
            "polling forward, always oldest to newest. Carry cursor from " +
            "the previous page.",
    ),
    beforeId: z.number().int().min(0).optional().describe(
        "Only changes with an id less than this: the cursor for walking " +
            "back through history. Pass the smallest id already held.",
    ),
    changeKind: z.array(z.enum(["added", "amended", "removed"])).min(1)
        .optional().describe(
            "Keep only these kinds of change. Omit for all three.",
        ),
    order: z.enum(["asc", "desc"]).optional().describe(
        "'desc' (default) is newest first; 'asc' replays the section's " +
            "history forward.",
    ),
}).strict();
