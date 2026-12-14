import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zRaw,
    zVideoId,
    zVideoUrl,
} from "../../../schema/common.ts";

/** GET /tiktok/video/comments query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zVideoCommentsQueryParams = z.object({
    video_id: zVideoId.optional(),
    url: zVideoUrl.optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
