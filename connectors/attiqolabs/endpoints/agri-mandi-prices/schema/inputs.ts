import { z } from "zod";

export const zAgriMandiPricesBody = z.object({
    state: z.string().min(1).max(64).describe(
        "Indian state or UT name, e.g. 'Maharashtra', 'Karnataka', or 'Uttar Pradesh'.",
    ),
    commodity: z.string().min(1).max(64).optional().describe(
        "Case-insensitive substring filter on commodity, e.g. 'Onion', 'Tomato', or 'Wheat'.",
    ),
    district: z.string().min(1).max(64).optional().describe(
        "Case-insensitive substring filter on district.",
    ),
    market: z.string().min(1).max(64).optional().describe(
        "Case-insensitive substring filter on APMC market name.",
    ),
    limit: z.number().int().min(1).max(50).optional().describe(
        "Maximum records to return (1-50).",
    ),
}).strict();
