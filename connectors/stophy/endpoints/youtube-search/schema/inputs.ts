import { z } from "zod";
import { zCursor } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `youtube/search` site tool. */
export const zYoutubeSearchBody = z.object({
    query: z.string().min(1).describe(
        "What to search for.",
    ),
    type: z.enum(["video", "shorts", "channel", "playlist"]).describe(
        "What to find (vendor default video).",
    ).optional(),
    cursor: zCursor.optional(),
}).strict();
