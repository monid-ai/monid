import { z } from "zod";
import {
    zChId,
    zCount,
    zCursor,
    zFields,
    zHashtagName,
    zRaw,
} from "../../../schema/common.ts";

/** GET /tiktok/hashtag/videos query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zHashtagVideosQueryParams = z.object({
    hashtag: zHashtagName.optional(),
    ch_id: zChId.optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
