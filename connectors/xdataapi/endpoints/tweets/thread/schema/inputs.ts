import { z } from "zod";
import { zCursor } from "../../../../schema/common.ts";

/** `GET /tweets/{id}/thread` query parameters. */
export const zThreadQueryParams = z.object({
    cursor: zCursor,
}).strict();
