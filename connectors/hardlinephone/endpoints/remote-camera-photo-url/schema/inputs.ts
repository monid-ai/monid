import { z } from "zod";

/** `remote_camera_photo_url` — mirrors the vendor's MCP tool input schema. */
export const zRemoteCameraPhotoUrlBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
});
