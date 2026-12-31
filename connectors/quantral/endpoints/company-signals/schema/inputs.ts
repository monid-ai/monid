import { z } from "zod";

/** GET /companies/{ticker}/signals query params (Quantral OpenAPI, 2026-12-08). */
export const zCompanySignalsQueryParams = z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional().describe(
        "Calendar month as YYYY-MM. Default: the most recent mentions.",
    ),
}).strict();
