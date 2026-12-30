import { z } from "zod";

/** `remote_key` — mirrors the vendor's MCP tool input schema. */
export const zRemoteKeyBody = z.object({
    hardware_id: z.number().int().describe(
        "Device ID from list_remote_androids.",
    ),
    key: z.enum([
        "back",
        "home",
        "app_switcher",
        "enter",
        "delete",
        "volume_up",
        "volume_down",
    ]).describe("Key to press."),
    repeat_times: z.number().int().min(1).max(100).optional().describe(
        "Number of times to press the key (1-100, default 1), with a 100ms " +
            "delay between presses.",
    ),
});
