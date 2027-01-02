import { z } from "zod";
import {
    zCount,
    zCursor,
    zReplies,
    zSince,
    zSinceId,
} from "../../../../schema/common.ts";

/** `GET /users/{user}/tweets` query parameters. */
export const zUserTweetsQueryParams = z.object({
    count: zCount(100).describe(
        "Items to return, 1 to 100. Provider default 20.",
    ).optional(),
    replies: zReplies,
    since_id: zSinceId,
    since: zSince,
    cursor: zCursor,
}).strict();
