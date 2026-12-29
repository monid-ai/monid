import { z } from "zod";
import {
    zCourtId,
    zCursor,
    zDate,
    zJudgeId,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

/** Mirror of the dockets list query string (OpenAPI read 2026-12-13). */
export const zInput = z.object({
    courtId: zCourtId.optional().describe(
        "Keep only this court, e.g. 'US_FED_CA9'.",
    ),
    docketNumber: z.string().min(2).max(60).optional().describe(
        "Docket number. Common spellings match: '21cv1234' finds " +
            "'1:21-cv-01234'.",
    ),
    name: z.string().min(3).max(200).optional().describe(
        "Words of the case caption (party names).",
    ),
    dateFrom: zDate.optional().describe(
        "Earliest filing date, inclusive (YYYY-MM-DD).",
    ),
    dateTo: zDate.optional().describe(
        "Latest filing date, inclusive (YYYY-MM-DD).",
    ),
    natureOfSuit: z.string().min(2).max(100).optional().describe(
        "Words of the nature of suit, e.g. 'civil rights'.",
    ),
    cause: z.string().min(3).max(100).optional().describe(
        "Words of the cause of action, e.g. '42:1983'.",
    ),
    assignedJudgeId: zJudgeId.optional().describe(
        "Keep only dockets assigned to this judge (a judgeId from " +
            "the judges search).",
    ),
    jurisdictionBasis: z.enum([
        "federal_question",
        "diversity",
        "us_government_plaintiff",
        "us_government_defendant",
        "other",
    ]).optional().describe("Keep only dockets with this jurisdiction basis."),
    terminated: z.boolean().optional().describe(
        "true for dockets with a termination date, false for dockets with " +
            "none held, which does not prove the docket is open.",
    ),
    terminatedFrom: zDate.optional().describe(
        "Earliest termination date, inclusive (YYYY-MM-DD).",
    ),
    terminatedTo: zDate.optional().describe(
        "Latest termination date, inclusive (YYYY-MM-DD).",
    ),
    appealFromCourtId: zCourtId.optional().describe(
        "Keep only dockets appealed from this court.",
    ),
    sort: z.enum(["filed_desc", "filed_asc"]).optional().describe(
        "'filed_desc' (default, newest filing first) or 'filed_asc'.",
    ),
    limit: zLimit,
    offset: zOffset,
    cursor: zCursor,
}).strict();
