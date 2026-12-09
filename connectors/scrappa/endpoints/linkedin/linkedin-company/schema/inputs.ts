import { z } from "zod";

/** `GET /linkedin/company` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zLinkedinCompanyQueryParams = z.object({
    url: z.string().min(1).describe(
        "LinkedIn company URL. Required when company_id is omitted.",
    ).optional(),
    company_id: z.string().regex(new RegExp("^[1-9]\\d{0,19}$")).describe(
        "Numeric LinkedIn organization ID. Required when url is omitted.",
    ).optional(),
    use_cache: z.boolean().describe(
        "Whether to use cached results (default: false)",
    ).optional(),
    maximum_cache_age: z.number().int().min(1).describe(
        "Maximum age of cached results in seconds",
    ).optional(),
}).strict();
