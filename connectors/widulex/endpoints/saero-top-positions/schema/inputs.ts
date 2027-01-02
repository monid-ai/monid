import { z } from "zod";
import {
    zSaeroBasis,
    zSaeroTier,
    zSaeroWindow,
} from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_top_positions` input schema. */
export const zSaeroTopPositionsBody = z.object({
    window: zSaeroWindow.describe(
        "Window: 7d (default), 30d, or lifetime.",
    ).optional(),
    tier: zSaeroTier.describe(
        "Minimum sAERO size tier: 10k (default), 100k, or 1m.",
    ).optional(),
    basis: zSaeroBasis.describe(
        "total = fees + incentives (default); fee = swap fees only.",
    ).optional(),
    sort: z.enum(["apr", "earned", "size", "id", "moves", "days"]).describe(
        "Sort key descending, default apr.",
    ).optional(),
    limit: z.number().int().min(1).max(200).describe(
        "Rows to return, default 10, max 200.",
    ).optional(),
    show_all: z.boolean().describe(
        "Include positions that were not active every day or are below the tier.",
    ).optional(),
    search: z.string().describe(
        "Filter by position id, owner address, label, pool pair, or chain.",
    ).optional(),
});
