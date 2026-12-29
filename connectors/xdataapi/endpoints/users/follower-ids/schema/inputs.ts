import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /users/{user}/followers/ids` query parameters. */
export const zFollowerIdsQueryParams = z.object({
    count: zCount(200).describe(
        "Items to return, 1 to 200. Provider default 200.",
    ).optional(),
    cursor: zCursor,
}).strict();
