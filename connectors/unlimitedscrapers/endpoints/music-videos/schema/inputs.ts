import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zMusicId,
    zRaw,
} from "../../../schema/common.ts";

/** GET /tiktok/music/videos query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zMusicVideosQueryParams = z.object({
    music_id: zMusicId,
    cursor: zCursor.optional(),
    count: zCount(
        50,
        "accepted, default 30; TikTok sets the real page size, about 12-14",
    ).optional(),
    include_similar: z.boolean().describe(
        "true: also videos using other sounds of the same song (TikTok's " +
            "whole sound group). Default: only videos whose sound is " +
            "exactly music_id.",
    ).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
