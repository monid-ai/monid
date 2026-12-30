import { z } from "zod";

/** `remote_camera_photo` — mirrors the vendor's MCP tool input schema. */
export const zRemoteCameraPhotoBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
});
