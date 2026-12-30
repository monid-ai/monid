import { z } from "zod";
import { zDate, zPage } from "../../../schema/common.ts";

/**
 * GET /filings query — faithful mirror of the Monid API being built in
 * parallel. Optionality only; defaults live at the binding.
 */
export const zFilingsSearchQueryParams = z.object({
    query: z.string().min(1).max(500).describe(
        "Keyword search over filing titles, file numbers, dockets, and " +
            "stored text snippets. Example: STA 902-928.",
    ).optional(),
    company: z.string().min(1).max(200).describe(
        "Operator or filer name. Example: AST SpaceMobile.",
    ).optional(),
    dateFrom: zDate.optional().describe(
        "Earliest filing date, inclusive (YYYY-MM-DD).",
    ),
    dateTo: zDate.optional().describe(
        "Latest filing date, inclusive (YYYY-MM-DD).",
    ),
    page: zPage.optional(),
    pageSize: z.number().int().min(1).max(25).describe(
        "Results per page (1-25). Defaults to 25.",
    ).optional(),
}).strict();
