import { z } from "zod";
import {
    zFields,
    zRaw,
    zSecUserId,
    zUserId,
    zUsername,
} from "../../../schema/common.ts";

/** GET /tiktok/user/profile query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zUserProfileQueryParams = z.object({
    username: zUsername.optional(),
    user_id: zUserId.optional(),
    sec_user_id: zSecUserId.optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
