import { z } from "zod";
import { zCount, zCursor } from "../../../../schema/common.ts";

/** `GET /tweets/{id}/quotes` query parameters. */
export const zQuotesQueryParams = z.object({
    count: zCount(50).describe(
        "Items to return, 1 to 50. Provider default 20.",
    ).optional(),
    cursor: zCursor,
}).strict();
