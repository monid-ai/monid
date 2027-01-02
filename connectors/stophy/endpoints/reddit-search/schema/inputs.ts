import { z } from "zod";
import { zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `reddit/search` site tool. */
export const zRedditSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to search for.",
    ),
    type: z.enum(["posts", "communities", "users"]).describe(
        "What to find (vendor default posts).",
    ).optional(),
    subreddit: z.string().min(1).describe(
        "Search only inside this subreddit.",
    ).optional(),
    cursor: zCursor.optional(),
}).strict();
