import { z } from "zod";
import { zMetricWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `metric_top_lps` input schema. */
export const zMetricTopLpsBody = z.object({
    window: zMetricWindow.describe(
        "Window: 7d, 30d (default), or month.",
    ).optional(),
    sort: z.enum(["apr", "earned_usd", "pnl_usd", "value_end_usd"]).describe(
        "Sort key descending, default apr.",
    ).optional(),
    min_value_usd: z.number().min(0).describe(
        "Only addresses with value_end_usd >= this, default 0.",
    ).optional(),
    limit: z.number().int().min(1).max(200).describe(
        "Rows to return, default 10, max 200.",
    ).optional(),
});
