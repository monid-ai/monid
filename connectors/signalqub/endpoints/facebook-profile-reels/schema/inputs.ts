import { z } from "zod";
import { cursor, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    cursor: cursor,
    next_page_id: z.string().min(1).optional().describe(
        "Secondary page ID returned alongside the Reels cursor.",
    ),
});
