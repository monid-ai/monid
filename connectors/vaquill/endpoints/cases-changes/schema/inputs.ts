import { z } from "zod";
import { zCourtId, zCursor, zLimit } from "../../../schema/case-law.ts";

export const zInput = z.object({
    since: z.string().min(10).max(40).describe("ISO 8601 date-time."),
    cursor: zCursor.optional().describe("The previous page's `nextCursor`."),
    courtId: zCourtId.optional().describe("One court."),
    limit: zLimit.optional().describe("Rows per page."),
});
