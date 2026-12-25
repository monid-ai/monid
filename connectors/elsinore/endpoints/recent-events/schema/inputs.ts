import { z } from "zod";
import { zBefore, zLimit } from "../../../schema/common.ts";

/** GET /v1/events query params. */
export const zRecentEventsQueryParams = z.object({
    limit: zLimit.optional(),
    before: zBefore.optional(),
}).strict();
