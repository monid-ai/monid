import { z } from "zod";

/** `remote_swipe` — mirrors the vendor's MCP tool input schema. */
export const zRemoteSwipeBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
    x1: z.number().int().describe("Start X pixel coordinate."),
    y1: z.number().int().describe("Start Y pixel coordinate."),
    x2: z.number().int().describe("End X pixel coordinate."),
    y2: z.number().int().describe("End Y pixel coordinate."),
    duration_ms: z.number().int().optional().describe(
        "Optional swipe duration in milliseconds (longer = slower drag).",
    ),
});
