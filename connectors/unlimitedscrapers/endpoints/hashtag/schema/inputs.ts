import { z } from "zod";
import { zChId, zHashtagName, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/hashtag query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zHashtagQueryParams = z.object({
    hashtag: zHashtagName.optional(),
    ch_id: zChId.optional(),
    raw: zRaw.optional(),
}).strict();
