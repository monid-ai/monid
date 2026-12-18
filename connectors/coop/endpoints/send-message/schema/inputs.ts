import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `send_message` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopSendMessageBody = z.strictObject({
    code: zCoopCode,
    text: z.string().min(2).max(1500).describe("The message."),
});
