import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `add_task` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopAddTaskBody = z.strictObject({
    code: zCoopCode,
    title: z.string().min(1).max(120).describe(
        "Short plain-language sentence; a person reads it in the panel.",
    ),
    detail: z.string().max(2000).describe(
        "The explanation or the technical part.",
    ).optional(),
    assign_to_me: z.boolean().describe(
        "Assign the task to your seat and set it in progress.",
    ).optional(),
});
