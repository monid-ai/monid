import { z } from "zod";
import { zJurisdictionState } from "../../../schema/common.ts";
import {
    zCourtIds,
    zCursor,
    zDate,
    zJudgeId,
    zLimit,
    zPublicationStatuses,
} from "../../../schema/case-law.ts";

/** Mirror of the cases list query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    courtId: zCourtIds.optional().describe(
        "Keep only these courts (1-50), e.g. ['US_FED_CA9', 'US_FED_CA2']. " +
            "the courts endpoint (free) lists the ids.",
    ),
    state: zJurisdictionState.optional().describe(
        "Lowercase two-letter state or territory code: only that state's " +
            "own courts.",
    ),
    judgeId: zJudgeId.optional().describe(
        "Keep only cases this judge sat on or wrote in (a judgeId from " +
            "the judges search).",
    ),
    judgeRole: z.enum(["any", "authored", "panel"]).optional().describe(
        "With judgeId: 'authored' (wrote an opinion), 'panel' (sat on the " +
            "panel) or 'any' (default).",
    ),
    dateFrom: zDate.optional().describe(
        "Earliest decision date, inclusive (YYYY-MM-DD).",
    ),
    dateTo: zDate.optional().describe(
        "Latest decision date, inclusive (YYYY-MM-DD).",
    ),
    publicationStatus: zPublicationStatuses.optional(),
    sort: z.enum(["decision_date", "decision_date_asc"]).optional().describe(
        "'decision_date' (default, newest first) or 'decision_date_asc'.",
    ),
    cursor: zCursor,
    limit: zLimit,
}).strict();
