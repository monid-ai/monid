import { z } from "zod";

/**
 * `POST /desearch/reddit/search` body — the OpenAPI mirror (D25). Not
 * mirrored: `cursor` (the next-page cursor arrives in the
 * `x-desearch-next-cursor` RESPONSE HEADER — see endpoint.ts).
 */
export const zRedditSearchBody = z.object({
    query: z.string().min(1).max(500).describe(
        "Keyword or phrase to search across Reddit posts.",
    ),
    sort: z.enum(["relevance", "new", "top", "comment_count"]).optional()
        .describe(
            "Result order. relevance: best match first. new: newest " +
                "first. top: most upvoted first. comment_count: most " +
                "commented first.",
        ),
    timeframe: z.enum(["all", "day", "week", "month", "year"]).optional()
        .describe("Only return posts from this window."),
}).strict();
