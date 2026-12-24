import { z } from "zod";
import { zJurisdictionState } from "../../../schema/common.ts";
import {
    zCourtIds,
    zCourtLevel,
    zCourtSystem,
    zDate,
    zJudgeId,
    zLimit,
    zOffset,
    zPublicationStatuses,
} from "../../../schema/case-law.ts";

/** Mirror of the case search request (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    query: z.string().min(1).max(1000).describe(
        "Words to find in opinion text; every word must appear in one " +
            "opinion. Put an exact phrase in double quotes: " +
            "'\"qualified immunity\" excessive force'. At most 50 words and " +
            "3 phrases. No Boolean operators: OR, NOT, *, w/n answer a free " +
            "422.",
    ),
    caseName: z.string().min(3).max(200).optional().describe(
        "Keep only cases whose name contains this text.",
    ),
    docketNumber: z.string().min(3).max(200).optional().describe(
        "Keep only cases whose docket number contains this text.",
    ),
    courtIds: zCourtIds.optional().describe(
        "Keep only these courts (1-50), e.g. ['US_FED_SCOTUS']. /us/courts " +
            "(free) lists the ids.",
    ),
    state: zJurisdictionState.optional().describe(
        "Lowercase two-letter state or territory code: only that state's " +
            "own courts. Combined with courtIds, a court must match both.",
    ),
    courtSystem: zCourtSystem.optional().describe(
        "Keep only courts of this system.",
    ),
    courtLevel: zCourtLevel.optional().describe(
        "Keep only courts of this level.",
    ),
    judgeId: zJudgeId.optional().describe(
        "Keep only cases this judge sat on or wrote in (a judgeId from " +
            "the judges search).",
    ),
    dateFrom: zDate.optional().describe(
        "Earliest decision date, inclusive (YYYY-MM-DD).",
    ),
    dateTo: zDate.optional().describe(
        "Latest decision date, inclusive (YYYY-MM-DD).",
    ),
    publicationStatus: zPublicationStatuses.optional(),
    minCitedBy: z.number().int().min(1).max(1_000_000).optional().describe(
        "Keep only cases cited by at least this many other cases.",
    ),
    sort: z.enum([
        "relevance",
        "decision_date",
        "decision_date_asc",
        "cited_by",
    ])
        .optional().describe(
            "'relevance' (default), 'decision_date' (newest first), " +
                "'decision_date_asc' (oldest first) or 'cited_by' (most " +
                "cited first; can run out of time on a common query).",
        ),
    passages: z.number().int().min(1).max(3).optional().describe(
        "Matching passages per case (1-3, default 1), about 500 characters " +
            "each. Same price.",
    ),
    limit: zLimit,
    offset: zOffset,
    // The OpenAPI gives this one cursor no maximum length.
    cursor: z.string().min(1).optional().describe(
        "nextCursor of the previous page, in place of offset. Keep the same " +
            "query and filters.",
    ),
}).strict();
