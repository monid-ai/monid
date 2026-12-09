import { z } from "zod";

/** `GET /linkedin/company` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zLinkedinCompanyQueryParams = z.object({
    url: z.string().describe(
        "Required. LinkedIn company URL.",
    ),
    use_cache: z.boolean().describe(
        "Whether to use cached results (default: false)",
    ).optional(),
    maximum_cache_age: z.number().int().min(1).describe(
        "Maximum age of cached results in seconds",
    ).optional(),
}).strict();
