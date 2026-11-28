import { z } from "zod";
import { zRaw, zVideoId, zVideoUrl } from "../../../schema/common.ts";

/** GET /tiktok/video query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zVideoQueryParams = z.object({
    video_id: zVideoId.optional(),
    url: zVideoUrl.optional(),
    raw: zRaw.optional(),
}).strict();
