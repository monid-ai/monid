import { z } from "zod";
import {
    zCount,
    zCursor,
    zSince,
    zSinceId,
} from "../../../../schema/common.ts";

/** `GET /lists/{id}/tweets` query parameters. */
export const zListTweetsQueryParams = z.object({
    count: zCount(100).describe(
        "Items to return, 1 to 100. Provider default 20.",
    ).optional(),
    since_id: zSinceId,
    since: zSince,
    cursor: zCursor,
}).strict();
