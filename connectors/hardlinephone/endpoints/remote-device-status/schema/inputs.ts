import { z } from "zod";

/** `remote_device_status` — mirrors the vendor's MCP tool input schema. */
export const zRemoteDeviceStatusBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
});
