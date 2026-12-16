import { z } from "zod";

/** GET /v1/funding query parameters. */
export const zFundingQueryParams = z.object({
    since_days: z.number().int().min(1).max(180).describe(
        "Filings from the last N days, 1-180. Default 30.",
    ).optional(),
    min_sold_usd: z.number().int().min(0).describe(
        "Minimum amount already sold, in USD. Example: 500000.",
    ).optional(),
    min_offering_usd: z.number().int().min(0).describe(
        "Minimum total offering size, in USD.",
    ).optional(),
    state: z.string().regex(/^[A-Za-z0-9]{1,4}$/).describe(
        "US state code of the issuer. Example: CA, NY, TX.",
    ).optional(),
    has_verified_domain: z.boolean().describe(
        "Only filings matched to a company domain (true) or not yet " +
            "matched (false).",
    ).optional(),
    min_distribution_gap: z.number().int().min(0).max(100).describe(
        "Minimum distribution-gap score of the matched company, 0-100.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Rows per page, 1-100. Default 50.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Rows to skip. Default 0.",
    ).optional(),
}).strict();
