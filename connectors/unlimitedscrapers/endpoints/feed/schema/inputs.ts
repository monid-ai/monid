import { z } from "zod";
import { zCount, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/feed query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zFeedQueryParams = z.object({
    count: zCount(
        20,
        "accepted, default 20; TikTok sets the real page size, about 7-12",
    ).optional(),
    raw: zRaw.optional(),
}).strict();
