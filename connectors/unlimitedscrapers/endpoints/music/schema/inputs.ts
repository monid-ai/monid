import { z } from "zod";
import { zMusicId, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/music query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zMusicQueryParams = z.object({
    music_id: zMusicId,
    raw: zRaw.optional(),
}).strict();
