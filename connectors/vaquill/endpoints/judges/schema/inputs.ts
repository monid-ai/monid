import { z } from "zod";
import {
    zCourtId,
    zCursor,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    name: z.string().min(2).max(100).optional().describe("Match on the name."),
    courtId: zCourtId.optional().describe("One court."),
    active: z.boolean().optional().describe("Sitting judges only."),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
    cursor: zCursor.optional().describe("The previous page's `nextCursor`."),
});
