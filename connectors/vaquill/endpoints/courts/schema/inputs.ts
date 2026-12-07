import { z } from "zod";
import { zLimit, zOffset, zUsState } from "../../../schema/case-law.ts";

export const zInput = z.strictObject({
    state: zUsState.optional().describe("Two-letter code."),
    level: z.enum([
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
    system: z.enum(["federal", "state", "territorial", "tribal", "military"])
        .optional().describe("Court system."),
    isActive: z.boolean().optional().describe("Active courts only."),
    q: z.string().min(2).max(100).optional().describe("Match on the name."),
    include: z.enum(["coverage", "coverage.years"]).optional().describe(
        "Add coverage figures.",
    ),
    limit: zLimit.optional().describe("Rows per page, up to 100."),
    offset: zOffset.optional().describe("Rows to skip, up to 10000."),
});
