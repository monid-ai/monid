import { z } from "zod";
import {
    zCount,
    zCursor,
    zRaw,
    zUserId,
    zUsername,
} from "../../../schema/common.ts";

/** GET /tiktok/user/posts query params — the vendor mirror
 *  (https://unlimitedscrapers.com/llms.txt, 2026-11-28). */
export const zUserPostsQueryParams = z.object({
    username: zUsername.optional(),
    user_id: zUserId.optional(),
    cursor: zCursor.optional(),
    count: zCount(35).optional(),
    raw: zRaw.optional(),
}).strict();
