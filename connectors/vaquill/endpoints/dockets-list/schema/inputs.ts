import { z } from "zod";
import {
    zCourtId,
    zCursor,
    zDate,
    zJudgeId,
    zLimit,
    zOffset,
} from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    courtId: zCourtId.optional().describe("One court."),
    docketNumber: z.string().min(2).max(60).optional().describe(
        "Docket number.",
    ),
    name: z.string().min(3).max(200).optional().describe(
        "Party or caption name.",
    ),
    dateFrom: zDate.optional().describe("Earliest date, YYYY-MM-DD."),
    dateTo: zDate.optional().describe("Latest date, YYYY-MM-DD."),
    natureOfSuit: z.string().min(2).max(100).optional().describe(
        "Nature of suit.",
    ),
    cause: z.string().min(3).max(100).optional().describe("Cause of action."),
    assignedJudgeId: zJudgeId.optional().describe("Assigned judge."),
    jurisdictionBasis: z.enum([
        "federal_question",
        "diversity",
        "us_government_plaintiff",
        "us_government_defendant",
        "other",
    ]).optional().describe("Basis of federal jurisdiction."),
    terminated: z.boolean().optional().describe("Closed or open."),
    terminatedFrom: zDate.optional().describe("Closed on or after."),
    terminatedTo: zDate.optional().describe("Closed on or before."),
    appealFromCourtId: zCourtId.optional().describe("Court appealed from."),
    sort: z.enum(["filed_desc", "filed_asc"]).optional().describe(
        "Newest first by default.",
    ),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
    cursor: zCursor.optional().describe("The previous page's `nextCursor`."),
});
