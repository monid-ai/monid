import { z } from "zod";
import { zFilingId } from "../../../schema/common.ts";

/**
 * GET /fcc-filing query — the filing id is a query parameter, not a
 * path segment. Optionality only; defaults live at the binding.
 */
export const zFccFilingQueryParams = z.object({
    id: zFilingId,
    text_offset: z.number().int().min(0).max(16_000).describe(
        "Character offset into stored document text. Defaults to 0.",
    ).optional(),
    text_limit: z.number().int().min(1).max(16_000).describe(
        "Characters of stored document text to return (1-16000). " +
            "Defaults to 4000.",
    ).optional(),
}).strict();
