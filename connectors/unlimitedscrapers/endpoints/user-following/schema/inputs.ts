import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zRaw,
    zSecUserId,
    zUserId,
    zUsername,
} from "../../../schema/common.ts";

/** GET /tiktok/user/following query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zUserFollowingQueryParams = z.object({
    username: zUsername.optional(),
    user_id: zUserId.optional(),
    sec_user_id: zSecUserId.optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
