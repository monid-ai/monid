import { z } from "zod";
import { zFields, zMusicId, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/music query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zMusicQueryParams = z.object({
    music_id: zMusicId,
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
