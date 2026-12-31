import { z } from "zod";
import { zCompany, zDate, zLimit, zOffset } from "../../../schema/common.ts";

/**
 * GET /filings/search query parameters.
 * Optionality only; defaults live at the endpoint binding.
 */
export const zFilingsSearchQueryParams = z.object({
    query: z.string().min(1).max(160).describe(
        "Optional search text across titles, filers, dockets, and stored text. " +
            "Omit to list newest filings. Example: Supplemental Coverage.",
    ).optional(),
    company: zCompany.optional(),
    docket: z.string().min(1).max(64).describe(
        "Optional docket or file number. Example: 23-65 or SAT-STA-20260605-00230.",
    ).optional(),
    filer: z.string().min(1).max(120).describe(
        "Optional filer name substring.",
    ).optional(),
    source: z.enum([
        "ecfs",
        "icfs",
        "icfs-application",
        "icfs-pleading",
        "els",
    ]).describe(
        "Optional FCC system filter: ecfs, icfs, icfs-application, " +
            "icfs-pleading, or els.",
    ).optional(),
    filed_from: zDate.optional().describe(
        "Earliest filing date, inclusive (YYYY-MM-DD).",
    ),
    filed_to: zDate.optional().describe(
        "Latest filing date, inclusive (YYYY-MM-DD).",
    ),
    include_public_comments: z.boolean().describe(
        "Include ECFS express comments from the public. Defaults to false.",
    ).optional(),
    limit: zLimit.optional(),
    offset: zOffset.optional(),
}).strict();
