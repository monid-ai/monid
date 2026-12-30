import { z } from "zod";

/** `remote_text` — mirrors the vendor's MCP tool input schema. */
export const zRemoteTextBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
    text: z.string().max(1000).describe(
        "Text to type (printable ASCII only, max 1000 characters).",
    ),
});
