import { z } from "zod";
import { zFilingId, zPage } from "../../../schema/common.ts";

/** GET /filings/{id} path. */
export const zFilingPathParams = z.object({
    id: zFilingId,
}).strict();

/**
 * GET /filings/{id} query — stored document text is paginated.
 * Optionality only; defaults live at the binding.
 */
export const zFilingQueryParams = z.object({
    page: zPage.optional().describe(
        "1-indexed page of stored document text. Defaults to 1.",
    ),
    pageSize: z.number().int().min(1).max(20_000).describe(
        "Characters of stored text per page (1-20000). Defaults to 8000.",
    ).optional(),
}).strict();
