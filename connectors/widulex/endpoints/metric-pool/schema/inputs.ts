import { z } from "zod";
import { zMetricWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `metric_pool` input schema. */
export const zMetricPoolBody = z.object({
    pool: z.string().describe("0x pool contract address.").optional(),
    window: zMetricWindow.optional().describe(
        "Window: 7d, 30d (default), or month.",
    ),
    limit: z.number().int().min(1).max(100).describe(
        "Top LPs to include, default 10, max 100.",
    ).optional(),
});
