import { z } from "zod";
import {
    zChId,
    zCount,
    zCursor,
    zHashtagName,
    zRaw,
} from "../../../schema/common.ts";

/** GET /tiktok/hashtag/videos query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zHashtagVideosQueryParams = z.object({
    hashtag: zHashtagName.optional(),
    ch_id: zChId.optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
}).strict();
