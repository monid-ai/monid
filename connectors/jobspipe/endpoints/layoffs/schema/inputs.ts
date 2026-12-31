import { z } from "zod";

/** JobsPipe `GET /v1/layoffs` query (the vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeLayoffsQuery = z.strictObject({
    state: z.string().regex(/^[A-Za-z]{2}(,[A-Za-z]{2})*$/).optional()
        .describe("US states by two-letter postal code, comma-separated."),
    company: z.string().optional().describe(
        "A company's key (digits) or its website domain. Only notices " +
            "matched to that company are returned.",
    ),
    notice_date_gte: z.string().optional().describe(
        "Notices dated on or after this day (YYYY-MM-DD).",
    ),
    notice_date_lte: z.string().optional().describe(
        "Notices dated on or before this day (YYYY-MM-DD).",
    ),
    min_employees: z.number().int().min(1).optional().describe(
        "Only notices affecting at least this many employees. A notice " +
            "without a count is left out.",
    ),
    kind: z.enum(["layoff", "closure", "unknown"]).optional().describe(
        "layoff, closure, or unknown.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "Notices per page, 1 to 100. Default 25.",
    ).optional(),
    offset: z.number().int().min(0).max(10000).optional().describe(
        "Notices to skip. Pass the previous page's next_offset. Default 0.",
    ),
});
