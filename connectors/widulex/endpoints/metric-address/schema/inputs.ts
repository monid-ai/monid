import { z } from "zod";
import { zMetricWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `metric_address` input schema. */
export const zMetricAddressBody = z.object({
    address: z.string().describe("0x wallet address.").optional(),
    window: zMetricWindow.describe(
        "Window: 7d, 30d (default), or month.",
    ).optional(),
});
