import { z } from "zod";
import { zCompany, zDate, zLimit, zOffset } from "../../../schema/common.ts";

/**
 * GET /fcc-filings query — faithful mirror of the deployed Monid API.
 * Optionality only; defaults live at the binding.
 */
export const zFccFilingsQueryParams = z.object({
    query: z.string().min(1).max(500).describe(
        "Optional search text. Omit query to return the newest filings " +
            "for the chosen company. Example: STA 902-928.",
    ).optional(),
    company: zCompany.optional(),
    filer: z.string().min(1).max(200).describe(
        "Optional filer name substring.",
    ).optional(),
    source: z.enum([
        "icfs",
        "icfs-pleading",
        "icfs-pleading-other",
        "ecfs",
        "fcc_filings",
        "els",
    ]).describe(
        "Optional source: icfs, icfs-pleading, icfs-pleading-other, " +
            "ecfs, fcc_filings, or els. els is an alias for experimental " +
            "licence rows stored as fcc_filings.",
    ).optional(),
    filed_from: zDate.optional().describe(
        "Earliest filing date, inclusive (YYYY-MM-DD).",
    ),
    filed_to: zDate.optional().describe(
        "Latest filing date, inclusive (YYYY-MM-DD).",
    ),
    include_public_comments: z.boolean().describe(
        "Include ECFS express comments from members of the public. " +
            "Defaults to false.",
    ).optional(),
    limit: zLimit.optional(),
    offset: zOffset.optional(),
}).strict();
