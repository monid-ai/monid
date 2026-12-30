import { z } from "zod";

/** `remote_screenshot` — mirrors the vendor's MCP tool input schema. */
export const zRemoteScreenshotBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
});
