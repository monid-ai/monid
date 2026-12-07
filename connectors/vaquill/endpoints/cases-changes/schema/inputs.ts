import { z } from "zod";
import { zCourtId, zCursor, zLimit } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    since: z.string().max(40).regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/,
    ).describe(
        "ISO 8601 date-time.",
    ),
    cursor: zCursor.optional().describe("The previous page's `nextCursor`."),
    courtId: zCourtId.optional().describe("One court."),
    limit: zLimit.optional().describe("Rows per page."),
});
