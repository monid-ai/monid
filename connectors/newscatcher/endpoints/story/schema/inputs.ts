import { z } from "zod";

/** `GET /news-api/stories/{story_id}` parameters (OpenAPI v1.3.14, read
 *  2026-12-04). */
export const zStoryPathParams = z.object({
    // The vendor documents the id as "a UUID" without a pattern; search
    // results carry it as 32 hex digits, the story response hyphenated.
    // Only those two shapes pass.
    story_id: z.string().regex(
        /^(?:[0-9a-fA-F]{32}|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/,
    ).describe(
        "Id of the story (a UUID): the `story.id` of a " +
            "newscatcher#news-api/search result.",
    ),
}).strict();

export const zStoryQueryParams = z.object({
    limit: z.number().int().min(1).max(500).describe(
        "Number of articles to return, 1 to 500 (default 50). The price " +
            "does not depend on it.",
    ).optional(),
}).strict();
