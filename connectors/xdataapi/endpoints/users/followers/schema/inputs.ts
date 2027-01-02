import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /users/{user}/followers` query parameters. */
export const zFollowersQueryParams = z.object({
    count: zCount(200).describe(
        "Items to return, 1 to 200. Provider default 50.",
    ).optional(),
    cursor: zCursor,
}).strict();
