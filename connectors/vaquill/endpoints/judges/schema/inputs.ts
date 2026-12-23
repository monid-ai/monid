import { z } from "zod";
import {
    zCourtId,
    zCursor,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

/** Mirror of the judges query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    name: z.string().min(2).max(100).optional().describe(
        "Words of the judge's name, e.g. 'Sotomayor'.",
    ),
    courtId: zCourtId.optional().describe(
        "Keep only judges who have held a position on this court.",
    ),
    active: z.boolean().optional().describe(
        "true for judges with a position that has no end date, false for " +
            "the others.",
    ),
    limit: zLimit,
    offset: zOffset,
    cursor: zCursor,
}).strict();
