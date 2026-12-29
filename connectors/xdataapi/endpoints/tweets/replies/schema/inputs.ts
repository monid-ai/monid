import { z } from "zod";
import { zCursor } from "../../../../schema/common.ts";

/** `GET /tweets/{id}/replies` query parameters. */
export const zRepliesQueryParams = z.object({
    cursor: zCursor,
}).strict();
