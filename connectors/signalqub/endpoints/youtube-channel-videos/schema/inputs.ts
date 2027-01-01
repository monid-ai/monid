import { z } from "zod";
import { cursor, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    sort: z.enum(["latest", "popular"]).optional().describe(
        "Sort videos by recency or popularity.",
    ),
    continuationToken: cursor,
    is_paid_promotions: z.boolean().optional().describe(
        "Only include videos marked as paid promotions.",
    ),
    includeExtras: z.boolean().optional().describe(
        "Include additional video metadata.",
    ),
});
