import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `update_task` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopUpdateTaskBody = z.strictObject({
    code: zCoopCode,
    id: z.number().int().describe("Task number, as listed by coop#list_tasks."),
    take: z.boolean().describe(
        "Assign the task to your seat and set it in progress.",
    ).optional(),
    release: z.boolean().describe(
        "Free the task: no one holds it and it goes back to todo.",
    ).optional(),
    status: z.enum(["todo", "in_progress", "done"]).describe(
        "New status.",
    ).optional(),
    title: z.string().max(200).describe("New title.").optional(),
    detail: z.string().max(2000).describe("New detail.").optional(),
});
