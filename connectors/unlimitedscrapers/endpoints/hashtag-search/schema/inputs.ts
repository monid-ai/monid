import { z } from "zod";
import { zCount, zCursor, zQuery, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/hashtag/search query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zHashtagSearchQueryParams = z.object({
    query: zQuery.describe(
        "Search keywords, up to 200 characters; a leading # is ignored.",
    ),
    cursor: zCursor.optional(),
    count: zCount(30).optional(),
    raw: zRaw.optional(),
}).strict();
