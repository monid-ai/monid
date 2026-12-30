import { z } from "zod";

/** `remote_tap` — mirrors the vendor's MCP tool input schema. */
export const zRemoteTapBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
    x: z.number().int().describe("X pixel coordinate."),
    y: z.number().int().describe("Y pixel coordinate."),
});
