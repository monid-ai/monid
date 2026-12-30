import { z } from "zod";

/** `remote_screenshot_url` — mirrors the vendor's MCP tool input schema. */
export const zRemoteScreenshotUrlBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
});
