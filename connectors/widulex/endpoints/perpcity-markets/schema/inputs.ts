import { z } from "zod";

/** Mirror of the widulex MCP tool `perpcity_markets` input schema. */
export const zPerpcityMarketsBody = z.object({
    sort: z.enum(["volume_usd", "oi_usd", "fills", "liq_count"]).describe(
        "Sort key descending, default volume_usd.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Rows to return, default 10, max 100.",
    ).optional(),
});
