import { z } from "zod";
import { cursor, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    sort: z.enum(["newest", "popular"]).optional().describe(
        "Sort videos by recency or popularity.",
    ),
    continuationToken: cursor,
});
