import { z } from "zod";
import { zJurisdictionState } from "../../../schema/common.ts";
import {
    zCourtInclude,
    zCourtLevel,
    zCourtSystem,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

/** Mirror of the courts query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    q: z.string().min(2).max(100).optional().describe(
        "Words of the court's name or abbreviation, e.g. 'ninth' or " +
            "'5th Cir.'.",
    ),
    state: zJurisdictionState.optional().describe(
        "Lowercase two-letter state or territory code, e.g. 'ca': only " +
            "that state's courts.",
    ),
    system: zCourtSystem.optional().describe("Keep only this court system."),
    level: zCourtLevel.optional().describe("Keep only this court level."),
    isActive: z.boolean().optional().describe(
        "true for courts that still sit, false for courts that ended.",
    ),
    include: zCourtInclude,
    limit: zLimit,
    offset: zOffset,
}).strict();
