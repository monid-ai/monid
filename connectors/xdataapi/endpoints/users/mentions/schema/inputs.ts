import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /users/{user}/mentions` query parameters. */
export const zMentionsQueryParams = z.object({
    count: zCount(50).describe(
        "Items to return, 1 to 50. Provider default 20.",
    ).optional(),
    cursor: zCursor,
}).strict();
