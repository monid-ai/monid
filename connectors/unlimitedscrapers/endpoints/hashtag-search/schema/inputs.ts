import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zQuery,
    zRaw,
} from "../../../schema/common.ts";

/** GET /tiktok/hashtag/search query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zHashtagSearchQueryParams = z.object({
    query: zQuery.describe(
        "Search keywords, up to 200 bytes (UTF-8; about 66 Chinese or " +
            "Japanese characters); a leading # is ignored.",
    ),
    cursor: zCursor.optional(),
    count: zCount(30).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
