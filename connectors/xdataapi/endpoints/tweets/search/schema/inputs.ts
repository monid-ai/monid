import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /tweets/search` query parameters. */
export const zSearchQueryParams = z.object({
    q: z.string().min(1).max(512).describe(
        "X search query with its operators, at most 512 characters, e.g. " +
            "'from:github since:2026-12-01 -filter:replies'.",
    ),
    product: z.enum(["Latest", "Top", "People", "Photos", "Videos"]).describe(
        "Search tab. Provider default Latest. People returns profiles.",
    ).optional(),
    count: zCount(50).describe(
        "Items to return, 1 to 50. Provider default 20.",
    ).optional(),
    cursor: zCursor,
}).strict();
