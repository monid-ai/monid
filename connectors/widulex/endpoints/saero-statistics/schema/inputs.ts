import { z } from "zod";
import { zSaeroTier, zSaeroWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_statistics` input schema. */
export const zSaeroStatisticsBody = z.object({
    window: zSaeroWindow.optional().describe(
        "Window: 7d (default), 30d, or lifetime.",
    ),
    tier: zSaeroTier.optional().describe(
        "Minimum sAERO size tier: 10k (default), 100k, or 1m.",
    ),
});
