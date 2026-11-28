import { z } from "zod";
import { zCount, zCursor, zMusicId, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/music/videos query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zMusicVideosQueryParams = z.object({
    music_id: zMusicId,
    cursor: zCursor.optional(),
    count: zCount(
        50,
        "accepted, default 30; TikTok sets the real page size, about 12-14",
    ).optional(),
    raw: zRaw.optional(),
}).strict();
