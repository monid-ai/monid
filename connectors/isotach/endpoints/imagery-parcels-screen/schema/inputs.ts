import { z } from "zod";

export const zImageryParcelsScreenBody = z.object({
    county_fips: z.number().int().min(1000.0).max(99999.0).describe(
        "5-digit county FIPS (e.g. 48453 for Travis County TX).",
    ),
    min_shift: z.number().min(0.0).max(2.0).describe(
        "Minimum annual surface embedding cosine shift threshold.",
    ).optional(),
    peak_year: z.number().int().min(2017.0).max(2025.0).nullable().describe(
        "Filter by peak change year.",
    ).optional(),
    filing_link_status: z.string().nullable().describe(
        "Optional: linked | no_linked_filing_found | not_checked.",
    ).optional(),
    limit: z.number().int().min(1.0).max(200.0).optional(),
});
