import { z } from "zod";
import { zSaeroTier, zSaeroWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_top_owners` input schema. */
export const zSaeroTopOwnersBody = z.object({
    window: zSaeroWindow.optional().describe(
        "Window: 7d (default), 30d, or lifetime.",
    ),
    tier: zSaeroTier.optional().describe(
        "Minimum total sAERO size: 10k (default), 100k, or 1m.",
    ),
    sort: z.enum(["apr", "earned", "size", "positions"]).describe(
        "Sort key descending, default size.",
    ).optional(),
    limit: z.number().int().min(1).max(200).describe(
        "Rows to return, default 10, max 200.",
    ).optional(),
});
