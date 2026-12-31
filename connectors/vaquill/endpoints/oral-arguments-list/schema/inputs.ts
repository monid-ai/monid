import { z } from "zod";
import {
    zCourtId,
    zDate,
    zDocketId,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

/** Mirror of the oral arguments list query string (OpenAPI read
 *  2026-12-13). */
export const zInput = z.object({
    courtId: zCourtId.optional().describe(
        "Keep only this court, e.g. 'US_FED_SCOTUS'.",
    ),
    docketId: zDocketId.optional().describe(
        "Keep only the arguments of this docket.",
    ),
    dateFrom: zDate.optional().describe(
        "Earliest argument date, inclusive (YYYY-MM-DD).",
    ),
    dateTo: zDate.optional().describe(
        "Latest argument date, inclusive (YYYY-MM-DD).",
    ),
    limit: zLimit,
    offset: zOffset,
}).strict();
