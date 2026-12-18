import { z } from "zod";
import { zCoopCode } from "../../../schema/common.ts";

/**
 * `list_notes` arguments — a faithful mirror of the tool's inputSchema as
 * Coop's MCP server publishes it (`tools/list` on https://coopwork.ai/mcp,
 * read 2026-12-10). Strict, like the server's: an unknown key is rejected
 * there too.
 */
export const zCoopListNotesBody = z.strictObject({
    code: zCoopCode,
});
