import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /tweets/{id}/retweeters` query parameters. */
export const zRetweetersQueryParams = z.object({
    count: zCount(200).describe(
        "Items to return, 1 to 200. Provider default 50.",
    ).optional(),
    cursor: zCursor,
}).strict();
