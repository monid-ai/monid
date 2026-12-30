import { z } from "zod";

/** `remote_stay_awake` — mirrors the vendor's MCP tool input schema. */
export const zRemoteStayAwakeBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
    enabled: z.boolean().optional().describe(
        "true to keep the screen awake while charging, false to turn " +
            "that off. Omit to read the current setting.",
    ),
});
