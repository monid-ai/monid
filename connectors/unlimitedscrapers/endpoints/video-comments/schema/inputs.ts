import { z } from "zod";
import {
    zCount,
    zCursor,
    zRaw,
    zVideoId,
    zVideoUrl,
} from "../../../schema/common.ts";

/** GET /tiktok/video/comments query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zVideoCommentsQueryParams = z.object({
    video_id: zVideoId.optional(),
    url: zVideoUrl.optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
}).strict();
