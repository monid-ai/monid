import { z } from "zod";
import { zChId, zFields, zHashtagName, zRaw } from "../../../schema/common.ts";

/** GET /tiktok/hashtag query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zHashtagQueryParams = z.object({
    hashtag: zHashtagName.optional(),
    ch_id: zChId.optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
