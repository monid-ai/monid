import { z } from "zod";
import { zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `reddit/post` site tool. */
export const zRedditPostBody = z.object({
    post: z.string().min(1).describe(
        "Post link or id.",
    ),
    cursor: zCursor.optional(),
}).strict();
