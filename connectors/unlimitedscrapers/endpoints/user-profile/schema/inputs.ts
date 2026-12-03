import { z } from "zod";
import { zRaw, zUserId, zUsername } from "../../../schema/common.ts";

/** GET /tiktok/user/profile query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zUserProfileQueryParams = z.object({
    username: zUsername.optional(),
    user_id: zUserId.optional(),
    raw: zRaw.optional(),
}).strict();
