import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zRaw,
    zUserId,
    zUsername,
} from "../../../schema/common.ts";

/** GET /tiktok/user/followers query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zUserFollowersQueryParams = z.object({
    username: zUsername.optional(),
    user_id: zUserId.optional(),
    sec_user_id: z.string().min(1).max(256).describe(
        "The account's sec_uid (from unlimitedscrapers#tiktok/user/profile). " +
            "Optional: a username lookup fills it in; pass it alongside " +
            "user_id.",
    ).optional(),
    cursor: zCursor.optional(),
    count: zCount(50).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();
