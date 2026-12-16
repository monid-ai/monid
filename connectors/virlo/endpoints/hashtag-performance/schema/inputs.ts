import { z } from "zod";
import { zIsoDate } from "../../../schema/common.ts";

/** GET /v1/hashtags/{hashtag}/performance, mirrored from the vendor
 *  OpenAPI. */
export const zHashtagPathParams = z.object({
    hashtag: z.string().regex(/^[^#\s/]+$/).describe(
        "The hashtag without `#` (case does not matter), e.g. `fyp`.",
    ),
}).strict();

export const zHashtagPerformanceQuery = z.object({
    start_date: zIsoDate.optional().describe(
        "YYYY-MM-DD. Without `end_date`: that day to today.",
    ),
    end_date: zIsoDate.optional().describe(
        "YYYY-MM-DD. Without `start_date`: everything up to that day. Both " +
            "out: all-time totals. Both in: at most 90 days apart.",
    ),
}).strict();
