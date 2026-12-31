import { z } from "zod";
import { zSaeroTier, zSaeroWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_statistics` input schema. */
export const zSaeroStatisticsBody = z.object({
    window: zSaeroWindow.describe(
        "Window: 7d (default), 30d, or lifetime.",
    ).optional(),
    tier: zSaeroTier.describe(
        "Minimum sAERO size tier: 10k (default), 100k, or 1m.",
    ).optional(),
});
