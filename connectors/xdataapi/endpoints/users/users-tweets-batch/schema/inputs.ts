import { z } from "zod";
import {
    zCount,
    zReplies,
    zSince,
    zSinceId,
    zUserIds,
} from "../../../../schema/common.ts";

/** `POST /users/tweets/batch` body. */
export const zUsersTweetsBatchBody = z.object({
    ids: zUserIds.max(50).describe("Numeric user ids, 1 to 50."),
    count: zCount(20).describe(
        "Tweets for each user, 1 to 20. Provider default 3.",
    ).optional(),
    replies: zReplies,
    since_id: zSinceId,
    since: zSince,
}).strict();
