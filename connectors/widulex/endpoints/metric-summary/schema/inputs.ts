import { z } from "zod";
import { zMetricWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `metric_summary` input schema. */
export const zMetricSummaryBody = z.object({
    window: zMetricWindow.optional().describe(
        "Window: 7d, 30d (default), or month.",
    ),
});
