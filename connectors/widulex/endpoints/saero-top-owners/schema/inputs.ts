import { z } from "zod";
import { zSaeroTier, zSaeroWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_top_owners` input schema. */
export const zSaeroTopOwnersBody = z.object({
    window: zSaeroWindow.describe(
        "Window: 7d (default), 30d, or lifetime.",
    ).optional(),
    tier: zSaeroTier.describe(
        "Minimum total sAERO size: 10k (default), 100k, or 1m.",
    ).optional(),
    sort: z.enum(["apr", "earned", "size", "positions"]).describe(
        "Sort key descending, default size.",
    ).optional(),
    limit: z.number().int().min(1).max(200).describe(
        "Rows to return, default 10, max 200.",
    ).optional(),
});
