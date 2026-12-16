import { z } from "zod";
import {
    zCourtId,
    zCursor,
    zDate,
    zJudgeId,
    zLimit,
    zUsState,
} from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    courtId: zCourtId.optional().describe("One court."),
    state: zUsState.optional().describe("Two-letter state or territory code."),
    judgeId: zJudgeId.optional().describe("One judge."),
    judgeRole: z.enum(["any", "authored", "panel"]).optional().describe(
        "How the judge took part.",
    ),
    dateFrom: zDate.optional().describe("Earliest date, YYYY-MM-DD."),
    dateTo: zDate.optional().describe("Latest date, YYYY-MM-DD."),
    sort: z.enum(["decision_date", "decision_date_asc"]).optional().describe(
        "Newest first by default.",
    ),
    cursor: zCursor.optional().describe("The previous page's `nextCursor`."),
    limit: zLimit.optional().describe("Rows per page."),
});
