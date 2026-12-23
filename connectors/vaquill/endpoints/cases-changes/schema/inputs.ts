import { z } from "zod";
import { zCourtId, zCursor, zLimit } from "../../../schema/case-law.ts";

/** Mirror of the case change feed query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    since: z.string().max(40).regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/,
    ).describe(
        "Only cases added or changed after this moment, ISO 8601, e.g. " +
            "'2026-12-01T00:00:00Z'. UTC when it has no time zone.",
    ),
    courtId: zCourtId.optional().describe(
        "Keep only this court, e.g. 'US_FED_CA9'.",
    ),
    cursor: zCursor,
    limit: zLimit,
}).strict();
