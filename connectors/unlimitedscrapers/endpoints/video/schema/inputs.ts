import { z } from "zod";
import { zFields, zRaw, zVideoId, zVideoUrl } from "../../../schema/common.ts";

/** GET /tiktok/video query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zVideoQueryParams = z.object({
    video_id: zVideoId.optional(),
    url: zVideoUrl.optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
