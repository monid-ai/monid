import { z } from "zod";

/** GET /companies/search query params (Quantral OpenAPI, 2026-12-08). */
export const zCompanySearchQueryParams = z.object({
    query: z.string().min(1).max(100).describe(
        "Company name or ticker prefix.",
    ),
}).strict();
