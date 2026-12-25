import { z } from "zod";

/** GET /signals/top query params, mirrored from Quantral's OpenAPI (2026-12-08). */
export const zTopSignalsQueryParams = z.object({
    window: z.enum(["24h", "7d"]).optional().describe(
        "Look-back window (default 24h).",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Number of companies, highest score first (1-50, default 5).",
    ),
}).strict();
