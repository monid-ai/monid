import { z } from "zod";
import {
    zDate,
    zJudgeId,
    zLimit,
    zOffset,
    zUsState,
} from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    query: z.string().min(1).max(1000).describe(
        "Words or phrases to find in opinion text.",
    ),
    courtIds: z.array(z.string().regex(/^US_[A-Z0-9_]{2,40}$/)).max(50)
        .optional().describe("Court ids, from the courts endpoint."),
    state: zUsState.optional().describe("Two-letter state or territory code."),
    dateFrom: zDate.optional().describe("Earliest date, YYYY-MM-DD."),
    dateTo: zDate.optional().describe("Latest date, YYYY-MM-DD."),
    publicationStatus: z.array(
        z.enum([
            "published",
            "unpublished",
            "unknown",
            "errata",
            "separate",
            "in_chambers",
            "relating_to",
        ]),
    ).max(7).optional().describe("Publication statuses to keep."),
    judgeId: zJudgeId.optional().describe(
        "A judge id, from the judges endpoint.",
    ),
    sort: z.enum([
        "relevance",
        "decision_date",
        "decision_date_asc",
        "cited_by",
    ]).optional().describe("Result order; relevance by default."),
    minCitedBy: z.number().int().min(1).max(1000000).optional().describe(
        "Keep cases cited at least this often.",
    ),
    courtSystem: z.enum([
        "federal",
        "state",
        "territorial",
        "tribal",
        "military",
    ]).optional().describe("Court system."),
    courtLevel: z.enum([
        "supreme",
        "appellate",
        "trial",
        "bankruptcy",
        "bankruptcy_appellate",
        "special",
        "attorney_general",
        "agency",
        "other",
    ]).optional().describe("Court level."),
    caseName: z.string().min(3).max(200).optional().describe(
        "Match on the case name.",
    ),
    docketNumber: z.string().min(3).max(200).optional().describe(
        "Match on the docket number.",
    ),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip."),
    passages: z.number().int().min(1).max(3).optional().describe(
        "Passages per hit.",
    ),
});
